from __future__ import annotations

import json
from functools import lru_cache
from typing import Any

import joblib
import numpy as np
import pandas as pd

from app.config import ML_METRICS_PATH, ML_MODEL_PATH
from app.schemas import HealthAssessmentInput, RiskFactorItem

MEDICAL_DISCLAIMER = (
    "SetHealth AI provides educational information and estimated health risks. "
    "It is not a medical diagnosis and does not replace professional medical advice. "
    "Consult a qualified healthcare professional for diagnosis and treatment."
)

EMERGENCY_MESSAGE = (
    "Potentially life-threatening symptoms were reported. Call 112 or 108 (India) "
    "or go to the nearest emergency department immediately. Do not rely on a risk "
    "estimate or chatbot response."
)


@lru_cache(maxsize=1)
def load_model_bundle() -> tuple[Any, dict[str, Any]]:
    if not ML_MODEL_PATH.exists() or not ML_METRICS_PATH.exists():
        raise FileNotFoundError(
            "Diabetes ML model artifacts are missing. Run `python ml/train_diabetes_model.py` first."
        )
    model = joblib.load(ML_MODEL_PATH)
    metrics = json.loads(ML_METRICS_PATH.read_text(encoding="utf-8"))
    return model, metrics


def get_model_metadata() -> dict[str, Any]:
    _, metrics = load_model_bundle()
    return metrics


def _map_family_history_to_dpf(family_history: str, train_median: float) -> float:
    """Transparent heuristic mapping of self-reported family history to Pima DPF proxy.

    Documented limitation: The public Pima dataset encodes pedigree as a continuous
    score (0.08–2.42). When a user reports family history qualitatively, we map to
    conservative cohort quantiles rather than leaving it uninformative.
    """
    mapping = {
        "No": 0.24,
        "Unsure": train_median,
        "One parent/sibling": 0.62,
        "Multiple relatives": 0.98,
    }
    return float(mapping.get(family_history, train_median))


def predict_diabetes_risk(payload: HealthAssessmentInput) -> dict[str, Any]:
    model, metrics = load_model_bundle()
    medians = metrics["train_medians"]
    thresholds = metrics["thresholds"]
    low_med_thr = float(thresholds["low_medium"])
    med_high_thr = float(thresholds["medium_high"])

    height_m = payload.height_cm / 100.0
    bmi = round(payload.weight_kg / (height_m * height_m), 1)

    # Pima model features:
    # Pregnancies, Glucose, BloodPressure (diastolic in Pima), SkinThickness, Insulin, BMI, DPF, Age
    pregnancies_val = (
        float(payload.pregnancies)
        if payload.pregnancies is not None
        else (float(medians["Pregnancies"]) if payload.sex == "Female" else 0.0)
    )
    dpf_val = _map_family_history_to_dpf(payload.family_history, float(medians["DiabetesPedigreeFunction"]))

    row = pd.DataFrame(
        [
            {
                "Pregnancies": pregnancies_val,
                "Glucose": float(payload.fasting_glucose),
                "BloodPressure": float(payload.diastolic_bp),
                "SkinThickness": np.nan,  # Imputed with training median inside pipeline
                "Insulin": np.nan,        # Imputed with training median inside pipeline
                "BMI": float(bmi),
                "DiabetesPedigreeFunction": dpf_val,
                "Age": float(payload.age),
            }
        ],
        columns=metrics["feature_columns"],
    )

    prob = float(model.predict_proba(row)[0, 1])
    prob_rounded = round(prob, 4)

    if prob < low_med_thr:
        risk_category = "low"
    elif prob < med_high_thr:
        risk_category = "medium"
    else:
        risk_category = "high"

    emergency_flagged = len(payload.emergency_symptoms) > 0

    factors = _build_factors(payload, bmi, dpf_val, metrics)
    explanation = _build_explanation(risk_category, prob_rounded, low_med_thr, med_high_thr, payload, bmi)
    next_steps = _build_next_steps(risk_category, emergency_flagged, payload)

    return {
        "bmi": bmi,
        "model_name": metrics["model_name"],
        "model_version": metrics["model_version"],
        "estimated_probability": prob_rounded,
        "risk_category": risk_category,
        "threshold_low_medium": low_med_thr,
        "threshold_medium_high": med_high_thr,
        "emergency_flagged": emergency_flagged,
        "emergency_message": EMERGENCY_MESSAGE if emergency_flagged else None,
        "factors": [f.model_dump() for f in factors],
        "explanation": explanation,
        "next_steps": next_steps,
        "disclaimer": MEDICAL_DISCLAIMER,
    }


def _build_factors(
    payload: HealthAssessmentInput,
    bmi: float,
    dpf_val: float,
    metrics: dict[str, Any],
) -> list[RiskFactorItem]:
    items: list[RiskFactorItem] = []

    # Glucose
    if payload.fasting_glucose >= 126:
        items.append(RiskFactorItem(
            feature="Glucose",
            label="Fasting blood glucose",
            user_value=f"{payload.fasting_glucose:.0f} mg/dL",
            impact="elevating",
            note="Markedly above typical fasting screening ranges — discuss lab confirmation promptly with a doctor.",
        ))
    elif payload.fasting_glucose >= 100:
        items.append(RiskFactorItem(
            feature="Glucose",
            label="Fasting blood glucose",
            user_value=f"{payload.fasting_glucose:.0f} mg/dL",
            impact="elevating",
            note="Elevated relative to the cohort median; a strong contributor in the Logistic Regression model.",
        ))
    else:
        items.append(RiskFactorItem(
            feature="Glucose",
            label="Fasting blood glucose",
            user_value=f"{payload.fasting_glucose:.0f} mg/dL",
            impact="protective",
            note="Below elevated fasting ranges, reducing the model estimate.",
        ))

    # BMI
    if bmi >= 25.0:
        items.append(RiskFactorItem(
            feature="BMI",
            label="Body Mass Index (BMI)",
            user_value=f"{bmi:.1f} kg/m²",
            impact="elevating",
            note="Higher BMI increases the model's estimated risk score (also note Asian-Indian BMI guidance can differ from global cutoffs — confirm with your doctor).",
        ))
    elif bmi < 18.5:
        items.append(RiskFactorItem(
            feature="BMI",
            label="Body Mass Index (BMI)",
            user_value=f"{bmi:.1f} kg/m²",
            impact="context",
            note="Below typical healthy BMI ranges; consider checking nutritional status with a clinician.",
        ))
    else:
        items.append(RiskFactorItem(
            feature="BMI",
            label="Body Mass Index (BMI)",
            user_value=f"{bmi:.1f} kg/m²",
            impact="protective",
            note="Within typical standard range, contributing modestly lower estimated risk.",
        ))

    # Blood Pressure
    if payload.systolic_bp >= 140 or payload.diastolic_bp >= 90:
        items.append(RiskFactorItem(
            feature="BloodPressure",
            label="Blood pressure",
            user_value=f"{payload.systolic_bp}/{payload.diastolic_bp} mmHg",
            impact="elevating",
            note="Elevated reading; high blood pressure frequently co-occurs with metabolic risk.",
        ))
    else:
        items.append(RiskFactorItem(
            feature="BloodPressure",
            label="Blood pressure",
            user_value=f"{payload.systolic_bp}/{payload.diastolic_bp} mmHg",
            impact="neutral",
            note="Included in screening model (diastolic component maps directly to the Pima dataset feature).",
        ))

    # Family History
    if payload.family_history in ("One parent/sibling", "Multiple relatives"):
        items.append(RiskFactorItem(
            feature="DiabetesPedigreeFunction",
            label="Family history of diabetes",
            user_value=payload.family_history,
            impact="elevating",
            note=f"Mapped to pedigree proxy {dpf_val:.2f} (cohort median {metrics['train_medians']['DiabetesPedigreeFunction']:.2f}).",
        ))
    else:
        items.append(RiskFactorItem(
            feature="DiabetesPedigreeFunction",
            label="Family history of diabetes",
            user_value=payload.family_history,
            impact="protective" if payload.family_history == "No" else "neutral",
            note="Lower or unknown inherited risk proxy in the screening model.",
        ))

    # Age
    items.append(RiskFactorItem(
        feature="Age",
        label="Age",
        user_value=f"{payload.age} years",
        impact="elevating" if payload.age >= 45 else "neutral",
        note="Risk generally rises with age; regular preventive screening is recommended by public health portals.",
    ))

    # Qualitative Context (not directly in Pima cohort)
    if payload.hba1c is not None:
        items.append(RiskFactorItem(
            feature="HbA1c",
            label="HbA1c (optional context)",
            user_value=f"{payload.hba1c:.1f}%",
            impact="elevating" if payload.hba1c >= 5.7 else "protective",
            note="Shown as qualitative clinical context (HbA1c is not a feature in the Pima dataset). Share this value with your physician.",
        ))

    if payload.physical_activity == "Low":
        items.append(RiskFactorItem(
            feature="Activity",
            label="Physical activity",
            user_value=payload.physical_activity,
            impact="context",
            note="Low activity is a modifiable risk factor (qualitative context outside the Pima model).",
        ))

    if payload.symptoms:
        items.append(RiskFactorItem(
            feature="Symptoms",
            label="Reported symptoms",
            user_value=", ".join(payload.symptoms),
            impact="elevating",
            note="Self-reported symptoms warrant discussion with a clinician regardless of the model score.",
        ))

    return items


def _build_explanation(
    risk_category: str,
    probability: float,
    low_med_thr: float,
    med_high_thr: float,
    payload: HealthAssessmentInput,
    bmi: float,
) -> str:
    pct = probability * 100
    thr_lm = low_med_thr * 100
    thr_mh = med_high_thr * 100
    label_map = {"low": "Low", "medium": "Medium", "high": "High"}
    base = (
        f"Based on your entered measurements (fasting glucose {payload.fasting_glucose:.0f} mg/dL, "
        f"BMI {bmi:.1f} kg/m², BP {payload.systolic_bp}/{payload.diastolic_bp} mmHg, age {payload.age}), "
        f"the calibrated Logistic Regression screening model estimates a {pct:.1f}% probability, "
        f"which falls in the {label_map[risk_category]} Estimated Risk range "
        f"(recall-validated cutoffs: < {thr_lm:.1f}% low, {thr_lm:.1f}%–{thr_mh:.1f}% medium, ≥ {thr_mh:.1f}% high). "
        "This is an educational screening estimate — NOT a medical diagnosis."
    )
    if risk_category == "high":
        base += " Because the model prioritizes high sensitivity (recall) to avoid missing potential cases, please arrange a prompt clinical evaluation and laboratory testing with a qualified doctor."
    return base


def _build_next_steps(
    risk_category: str,
    emergency_flagged: bool,
    payload: HealthAssessmentInput,
) -> list[str]:
    steps: list[str] = []
    if emergency_flagged:
        steps.append("Call 112 or 108 immediately or visit the nearest emergency department.")

    if risk_category == "high":
        steps.append("Schedule a prompt appointment with a qualified physician or diabetologist for confirmatory lab testing (fasting glucose, HbA1c, or OGTT).")
        steps.append("Bring a copy of this assessment and any recent prescriptions or lab reports.")
    elif risk_category == "medium":
        steps.append("Discuss these screening factors and recommended follow-up lab intervals at your next medical check-up.")
        steps.append("Review general Indian diet, sleep, hydration, and regular physical activity habits.")
    else:
        steps.append("Continue preventive habits including balanced nutrition, regular movement, adequate sleep, and routine health checks.")

    if payload.symptoms:
        steps.append("Mention your reported symptoms explicitly to a doctor, even if the statistical score appears lower.")

    steps.append("Use the AI Health Assistant to prepare plain-language questions for your doctor visit.")
    return steps
