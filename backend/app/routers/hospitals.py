from __future__ import annotations

from typing import Any
from fastapi import APIRouter, HTTPException, Query, status

from app.services.hospital_service import find_nearby_hospitals, geocode_place

router = APIRouter(prefix="/api/hospitals", tags=["Nearby Hospitals & Live Location"])


@router.get("/nearby")
async def get_nearby_hospitals(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lon: float = Query(..., ge=-180.0, le=180.0),
    radius_km: int = Query(default=8, ge=1, le=25),
    facility_type: str = Query(default="hospital"),
    limit: int = Query(default=20, ge=1, le=30),
) -> dict[str, Any]:
    return await find_nearby_hospitals(
        lat=lat,
        lon=lon,
        radius_km=radius_km,
        facility_type=facility_type,
        limit=limit,
    )


@router.get("/geocode")
async def geocode_city_or_area(q: str = Query(..., min_length=2, max_length=150)) -> dict[str, Any]:
    try:
        location = await geocode_place(q)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Location search service is temporarily unavailable.",
        )
    if not location:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Could not find location '{q}'. Try a city name like Bengaluru, Mumbai, or New Delhi.",
        )
    return location
