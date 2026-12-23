from __future__ import annotations

from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Appointment,
    ChatbotConversation,
    Doctor,
    HealthAssessment,
    HealthReference,
    RiskResult,
    User,
)
from app.schemas import (
    AppointmentResponse,
    AppointmentStatusUpdateRequest,
    HealthReferenceCreate,
    HealthReferenceResponse,
    UserResponse,
)
from app.security import require_admin

router = APIRouter(prefix="/api/admin", tags=["Admin Management"], dependencies=[Depends(require_admin)])


@router.get("/stats")
def get_system_stats(db: Session = Depends(get_db)) -> dict[str, Any]:
    high_risk = db.query(RiskResult).filter(RiskResult.risk_category == "high").count()
    medium_risk = db.query(RiskResult).filter(RiskResult.risk_category == "medium").count()
    low_risk = db.query(RiskResult).filter(RiskResult.risk_category == "low").count()
    pending_appts = db.query(Appointment).filter(Appointment.status == "pending").count()

    return {
        "total_users": db.query(User).count(),
        "total_assessments": db.query(HealthAssessment).count(),
        "total_conversations": db.query(ChatbotConversation).count(),
        "total_doctors": db.query(Doctor).filter(Doctor.is_active == True).count(),
        "total_appointments": db.query(Appointment).count(),
        "pending_appointments": pending_appts,
        "total_references": db.query(HealthReference).filter(HealthReference.is_active == True).count(),
        "risk_breakdown": {
            "low": low_risk,
            "medium": medium_risk,
            "high": high_risk,
        },
    }


@router.get("/users", response_model=list[UserResponse])
def list_all_users(db: Session = Depends(get_db)) -> list[UserResponse]:
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [UserResponse.model_validate(u) for u in users]


@router.patch("/users/{user_id}/toggle-active", response_model=UserResponse)
def toggle_user_active(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserResponse:
    if user_id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own administrator account.",
        )
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    user.is_active = not user.is_active
    db.commit()
    db.refresh(user)
    return UserResponse.model_validate(user)


@router.get("/appointments", response_model=list[AppointmentResponse])
def list_all_appointments(db: Session = Depends(get_db)) -> list[AppointmentResponse]:
    rows = db.query(Appointment).order_by(Appointment.created_at.desc()).all()
    return [
        AppointmentResponse(
            id=a.id,
            user_id=a.user_id,
            user_name=a.user.full_name,
            user_email=a.user.email,
            doctor_id=a.doctor_id,
            doctor_name=a.doctor.name,
            doctor_specialty=a.doctor.specialty,
            doctor_location=a.doctor.location,
            doctor_is_demo=a.doctor.is_demo,
            preferred_date=a.preferred_date,
            preferred_time=a.preferred_time,
            reason=a.reason,
            status=a.status,
            admin_note=a.admin_note,
            created_at=a.created_at,
        )
        for a in rows
    ]


@router.patch("/appointments/{appointment_id}", response_model=AppointmentResponse)
def update_appointment_status(
    appointment_id: int,
    payload: AppointmentStatusUpdateRequest,
    db: Session = Depends(get_db),
) -> AppointmentResponse:
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")
    appt.status = payload.status
    appt.admin_note = payload.admin_note.strip()
    db.commit()
    db.refresh(appt)
    return AppointmentResponse(
        id=appt.id,
        user_id=appt.user_id,
        user_name=appt.user.full_name,
        user_email=appt.user.email,
        doctor_id=appt.doctor_id,
        doctor_name=appt.doctor.name,
        doctor_specialty=appt.doctor.specialty,
        doctor_location=appt.doctor.location,
        doctor_is_demo=appt.doctor.is_demo,
        preferred_date=appt.preferred_date,
        preferred_time=appt.preferred_time,
        reason=appt.reason,
        status=appt.status,
        admin_note=appt.admin_note,
        created_at=appt.created_at,
    )


@router.post("/references", response_model=HealthReferenceResponse, status_code=status.HTTP_201_CREATED)
def create_reference(
    payload: HealthReferenceCreate,
    db: Session = Depends(get_db),
) -> HealthReferenceResponse:
    ref = HealthReference(**payload.model_dump(), is_active=True)
    db.add(ref)
    db.commit()
    db.refresh(ref)
    return HealthReferenceResponse.model_validate(ref)


@router.delete("/references/{ref_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_reference(ref_id: int, db: Session = Depends(get_db)) -> None:
    ref = db.query(HealthReference).filter(HealthReference.id == ref_id).first()
    if not ref:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reference not found.")
    db.delete(ref)
    db.commit()
