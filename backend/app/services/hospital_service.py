"""Real nearby hospital finder using OpenStreetMap Nominatim (no API key required).

Privacy & safety rules:
- Coordinates are never stored in the database; they are used only to query nearby
  public healthcare facilities and compute exact Haversine distance.
- Never fabricates hospital records. If upstream data is unavailable, returns an
  empty list with an honest notice and direct Google Maps / 112 / 108 emergency links.
"""

from __future__ import annotations

import math
import time
from typing import Any
import httpx

NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"
USER_AGENT = "SetHealthAI/1.0 (educational healthcare web app; contact: admin@sethealth.org)"

# Short in-memory TTL cache (5 minutes) keyed by rounded coordinates to respect OSM rate limits
_CACHE: dict[tuple[float, float, int, str], tuple[float, dict[str, Any]]] = {}
_CACHE_TTL_SECONDS = 300.0


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return r * (2 * math.atan2(math.sqrt(a), math.sqrt(1 - a)))


def _format_address(item: dict[str, Any]) -> str:
    addr = item.get("address") or {}
    parts = [
        addr.get("road"),
        addr.get("suburb") or addr.get("neighbourhood"),
        addr.get("city") or addr.get("town") or addr.get("village") or addr.get("county"),
        addr.get("state"),
        addr.get("postcode"),
    ]
    cleaned = [p for p in parts if p]
    if cleaned:
        return ", ".join(dict.fromkeys(cleaned))
    return str(item.get("display_name") or "Address unavailable")


async def geocode_place(query: str) -> dict[str, Any] | None:
    q = query.strip()
    if not q:
        return None
    params = {
        "q": q,
        "format": "json",
        "limit": 1,
        "addressdetails": 1,
    }
    headers = {"User-Agent": USER_AGENT, "Accept-Language": "en"}
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(NOMINATIM_SEARCH_URL, params=params, headers=headers)
        resp.raise_for_status()
        rows = resp.json()
    if not rows:
        return None
    top = rows[0]
    return {
        "lat": float(top["lat"]),
        "lon": float(top["lon"]),
        "display_name": str(top.get("display_name") or q),
    }


async def find_nearby_hospitals(
    lat: float,
    lon: float,
    radius_km: int = 8,
    facility_type: str = "hospital",
    limit: int = 20,
) -> dict[str, Any]:
    radius_km = max(1, min(25, int(radius_km)))
    ftype = facility_type if facility_type in ("hospital", "clinic", "pharmacy") else "hospital"
    cache_key = (round(lat, 2), round(lon, 2), radius_km, ftype)

    now = time.monotonic()
    cached = _CACHE.get(cache_key)
    if cached and (now - cached[0]) < _CACHE_TTL_SECONDS:
        return cached[1]

    dlat = radius_km / 111.0
    dlon = radius_km / (111.0 * max(0.15, math.cos(math.radians(lat))))
    left = lon - dlon
    right = lon + dlon
    top = lat + dlat
    bottom = lat - dlat
    viewbox = f"{left:.5f},{top:.5f},{right:.5f},{bottom:.5f}"

    params = {
        "q": ftype,
        "format": "json",
        "limit": min(30, max(10, limit + 10)),
        "addressdetails": 1,
        "extratags": 1,
        "viewbox": viewbox,
        "bounded": 1,
    }
    headers = {"User-Agent": USER_AGENT, "Accept-Language": "en"}

    google_search_fallback = f"https://www.google.com/maps/search/{ftype}s/@{lat:.6f},{lon:.6f},14z"
    osm_search_url = f"https://www.openstreetmap.org/#map=14/{lat:.5f}/{lon:.5f}"

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.get(NOMINATIM_SEARCH_URL, params=params, headers=headers)
            resp.raise_for_status()
            raw_items = resp.json()
    except Exception:
        return {
            "center": {"lat": lat, "lon": lon},
            "radius_km": radius_km,
            "facility_type": ftype,
            "source": "OpenStreetMap Nominatim (temporarily unreachable)",
            "upstream_available": False,
            "notice": (
                "Live OpenStreetMap facility lookup is temporarily unreachable. "
                "Use the direct Google Maps button below to find nearby hospitals immediately, "
                "or call 112 / 108 (India) in an emergency."
            ),
            "google_maps_search_url": google_search_fallback,
            "osm_map_url": osm_search_url,
            "hospitals": [],
        }

    seen_keys: set[str] = set()
    facilities: list[dict[str, Any]] = []

    for item in raw_items:
        try:
            ilat = float(item["lat"])
            ilon = float(item["lon"])
        except (KeyError, TypeError, ValueError):
            continue

        dist = haversine_km(lat, lon, ilat, ilon)
        if dist > radius_km * 1.15:
            continue

        name = str(item.get("name") or "").strip()
        if not name or name.lower() in ("hospital", "clinic", "pharmacy", "medical", "doctor"):
            continue

        dedup_key = f"{name.lower()}|{round(ilat, 3)}|{round(ilon, 3)}"
        if dedup_key in seen_keys:
            continue
        seen_keys.add(dedup_key)

        ext = item.get("extratags") or {}
        phone = ext.get("phone") or ext.get("contact:phone") or None
        website = ext.get("website") or ext.get("contact:website") or None
        opening_hours = ext.get("opening_hours") or None
        emergency_tag = str(ext.get("emergency") or "").lower()
        emergency_services = (
            True
            if emergency_tag in ("yes", "true", "24/7")
            else (False if emergency_tag == "no" else None)
        )

        facilities.append(
            {
                "id": f"{item.get('osm_type', 'osm')}-{item.get('osm_id', len(facilities))}",
                "name": name,
                "facility_type": str(item.get("type") or ftype).replace("_", " ").title(),
                "address": _format_address(item),
                "lat": ilat,
                "lon": ilon,
                "distance_km": round(dist, 2),
                "phone": phone,
                "website": website,
                "opening_hours": opening_hours,
                "emergency_services": emergency_services,
                "directions_url": f"https://www.google.com/maps/dir/?api=1&destination={ilat:.6f},{ilon:.6f}",
                "osm_url": f"https://www.openstreetmap.org/?mlat={ilat:.6f}&mlon={ilon:.6f}#map=16/{ilat:.6f}/{ilon:.6f}",
            }
        )

    facilities.sort(key=lambda h: h["distance_km"])
    facilities = facilities[:limit]

    result = {
        "center": {"lat": lat, "lon": lon},
        "radius_km": radius_km,
        "facility_type": ftype,
        "source": "OpenStreetMap (Nominatim public open data)",
        "upstream_available": True,
        "notice": (
            "Data sourced from OpenStreetMap contributors. Emergency hours and phone numbers "
            "may change — call ahead when possible or dial 112 / 108 (India) in an emergency."
        ),
        "google_maps_search_url": google_search_fallback,
        "osm_map_url": osm_search_url,
        "hospitals": facilities,
    }
    _CACHE[cache_key] = (now, result)
    return result
