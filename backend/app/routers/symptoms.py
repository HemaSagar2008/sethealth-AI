from __future__ import annotations

from typing import Any
from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

from app.services.symptom_matcher import compare_symptoms, get_catalog, list_conditions

router = APIRouter(prefix="/api/symptoms", tags=["Symptom Reference & Comparison"])


class SymptomCompareRequest(BaseModel):
    selected_symptoms: list[str] = Field(default_factory=list, max_length=25)
    free_text: str = Field(default="", max_length=1000)
    red_flag_ids: list[str] = Field(default_factory=list, max_length=12)
    duration: str = Field(default="Not specified", max_length=60)
    severity: str = Field(default="Moderate", max_length=30)
    age_group: str = Field(default="Adult (18–64)", max_length=40)
    context_tags: list[str] = Field(default_factory=list, max_length=12)
    top_k: int = Field(default=6, ge=1, le=10)


@router.get("/catalog")
def symptom_catalog() -> dict[str, Any]:
    return get_catalog()


@router.get("/conditions")
def browse_conditions(
    q: str | None = Query(default=None),
    category: str | None = Query(default=None),
) -> list[dict[str, Any]]:
    return list_conditions(q=q, category=category)


@router.post("/compare")
def run_symptom_comparison(payload: SymptomCompareRequest) -> dict[str, Any]:
    return compare_symptoms(
        selected_symptoms=payload.selected_symptoms,
        free_text=payload.free_text,
        red_flag_ids=payload.red_flag_ids,
        duration=payload.duration,
        severity=payload.severity,
        age_group=payload.age_group,
        context_tags=payload.context_tags,
        top_k=payload.top_k,
    )
