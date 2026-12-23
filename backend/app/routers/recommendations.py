from __future__ import annotations

from typing import Any
from fastapi import APIRouter, Query

from app.services.diet_service import build_recommendations

router = APIRouter(prefix="/api/recommendations", tags=["Food & Lifestyle Tips"])


@router.get("")
def get_recommendations(
    diet_preference: str = Query(default="vegetarian"),
    allergies: str = Query(default=""),
) -> dict[str, Any]:
    return build_recommendations(diet_preference=diet_preference, allergies_text=allergies)
