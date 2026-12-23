from __future__ import annotations

from typing import Any
from fastapi import APIRouter, HTTPException, Query, status

from app.services.weather_service import get_current_weather

router = APIRouter(prefix="/api/weather", tags=["Live Temperature & Weather"])


@router.get("/current")
async def current_weather(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lon: float = Query(..., ge=-180.0, le=180.0),
) -> dict[str, Any]:
    try:
        return await get_current_weather(lat=lat, lon=lon)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Live weather service is temporarily unavailable.",
        )
