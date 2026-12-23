from __future__ import annotations

import json
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import HealthAssessment, RiskResult, User
from app.schemas import (
    AssessmentHistoryItem,
    HealthAssessmentInput,
    RiskFactorItem,
    RiskResultResponse,
)
from app.security import bearer_scheme, get_current_user
from app.services.ml_service import (
    EMERGENCY_MESSAGE,
    MEDICAL_DISCLAIMER,
    get_model_metadata,
    predict_diabetes_risk,
)
import jwt
from app.config import JWT_ALGORITHM, JWT_SECRET_KEY

router = APIRouter(prefix="/api/assessments", tags=["Health Risk Assessment"])


def _optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User | None:
    if not credentials or not credentials.credentials:
        return None
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id = int(payload.get("sub"))
    except (jwt.PyJWTError, TypeError, ValueError):
        return None
    return db.query(User).filter(User.id == user_id, User.is_active == True).first()


@router.get("/model-info")
def model_info() -> dict[str, Any]:
    return get_model_metadata()


@router.post("/predict", response_model=RiskResultResponse)
def predict_risk(
    payload: HealthAssessmentInput,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(_optional_user),
) -> RiskResultResponse:
    try:
        prediction = predict_diabetes_risk(payload)
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        )

    assessment_id: int | None = None
    created_at = None
    saved = False

    if current_user is not None:
        assessment = HealthAssessment(
            user_id=current_user.id,
            age=payload.age,
            sex=payload.sex,
            height_cm=payload.height_cm,
            weight_kg=payload.weight_kg,
            bmi=prediction["bmi"],
            systolic_bp=payload.systolic_bp,
            diastolic_bp=payload.diastolic_bp,
            fasting_glucose=payload.fasting_glucose,
            hba1c=payload.hba1c,
            family_history=payload.family_history,
            physical_activity=payload.physical_activity,
            symptoms_json=json.dumps(payload.symptoms),
            emergency_symptoms_json=json.dumps(payload.emergency_symptoms),
            existing_conditions_json=json.dumps(payload.existing_conditions),
        )
        db.add(assessment)
        db.flush()

        risk = RiskResult(
            assessment_id=assessment.id,
            model_name=prediction["model_name"],
            model_version=prediction["model_version"],
            estimated_probability=prediction["estimated_probability"],
            risk_category=prediction["risk_category"],
            threshold_low_medium=prediction["threshold_low_medium"],
            threshold_medium_high=prediction["threshold_medium_high"],
            emergency_flagged=prediction["emergency_flagged"],
            factors_json=json.dumps(prediction["factors"]),
            explanation=prediction["explanation"],
            next_steps_json=json.dumps(prediction["next_steps"]),
        )
        db.add(risk)
        db.commit()
        db.refresh(assessment)

        assessment_id = assessment.id
        created_at = assessment.created_at
        saved = True

    return RiskResultResponse(
        assessment_id=assessment_id,
        saved=saved,
        created_at=created_at,
        **prediction,
    )


@router.get("", response_model=list[AssessmentHistoryItem])
def list_my_assessments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AssessmentHistoryItem]:
    rows = (
        db.query(HealthAssessment)
        .filter(HealthAssessment.user_id == current_user.id)
        .order_by(HealthAssessment.created_at.desc())
        .all()
    )

    items: list[AssessmentHistoryItem] = []
    for a in rows:
        rr = a.risk_result
        if not rr:
            continue
        factors_raw = json.loads(rr.factors_json or "[]")
        next_steps_raw = json.loads(rr.next_steps_json or "[]")
        items.append(
            AssessmentHistoryItem(
                id=a.id,
                age=a.age,
                sex=a.sex,
                height_cm=a.height_cm,
                weight_kg=a.weight_kg,
                bmi=a.bmi,
                systolic_bp=a.systolic_bp,
                diastolic_bp=a.diastolic_bp,
                fasting_glucose=a.fasting_glucose,
                hba1c=a.hba1c,
                family_history=a.family_history,
                physical_activity=a.physical_activity,
                symptoms=json.loads(a.symptoms_json or "[]"),
                emergency_symptoms=json.loads(a.emergency_symptoms_json or "[]"),
                existing_conditions=json.loads(a.existing_conditions_json or "[]"),
                created_at=a.created_at,
                risk_result=RiskResultResponse(
                    assessment_id=a.id,
                    bmi=a.bmi,
                    model_name=rr.model_name,
                    model_version=rr.model_version,
                    estimated_probability=rr.estimated_probability,
                    risk_category=rr.risk_category,
                    threshold_low_medium=rr.threshold_low_medium,
                    threshold_medium_high=rr.threshold_medium_high,
                    emergency_flagged=rr.emergency_flagged,
                    emergency_message=EMERGENCY_MESSAGE if rr.emergency_flagged else None,
                    factors=[RiskFactorItem(**f) for f in factors_raw],
                    explanation=rr.explanation,
                    next_steps=next_steps_raw,
                    disclaimer=MEDICAL_DISCLAIMER,
                    saved=True,
                    created_at=rr.created_at,
                ),
            )
        )
    return items
