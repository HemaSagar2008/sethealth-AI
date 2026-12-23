"""Real-time local temperature & weather service via Open-Meteo (no API key required).

Privacy & safety rules:
- Coordinates are never stored in the database.
- Returns honest real-time weather data with general comfort/hydration tips only
  (never diagnostic or treatment advice).
"""

from __future__ import annotations

import time
from typing import Any
import httpx

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
_CACHE: dict[tuple[float, float], tuple[float, dict[str, Any]]] = {}
_CACHE_TTL_SECONDS = 600.0

WMO_CONDITIONS: dict[int, str] = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Light rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Light snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Light rain showers",
    81: "Moderate rain showers",
    82: "Heavy rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Severe thunderstorm with hail",
}


def _health_comfort_tip(temp_c: float, feels_like_c: float, humidity: int, weather_code: int) -> tuple[str, str]:
    """Return (level, general_tip)."""
    if feels_like_c >= 38 or temp_c >= 38:
        return (
            "high",
            "Very hot conditions: limit outdoor exertion during midday, sip plain water or unsweetened ORS/chaas regularly, and seek shade. Call 112/108 for fainting or confusion.",
        )
    if feels_like_c >= 33 or temp_c >= 33:
        return (
            "medium",
            "Warm weather: stay well hydrated, wear breathable cotton clothing, and take breaks indoors during peak afternoon heat.",
        )
    if weather_code in (61, 63, 65, 80, 81, 82, 95, 96, 99):
        return (
            "medium",
            "Rainy conditions: watch for standing water that can breed mosquitoes (dengue/malaria prevention), keep feet dry, and avoid flooded roads.",
        )
    if temp_c <= 14:
        return (
            "medium",
            "Cool weather: dress in warm layers, especially for children and older adults, and keep asthma relievers accessible if prescribed.",
        )
    if humidity >= 80:
        return (
            "low",
            "High humidity: pace outdoor walks, drink water even if not thirsty, and keep skin clean and dry to help prevent fungal irritation.",
        )
    return (
        "low",
        "Comfortable conditions for gentle outdoor movement like a brisk walk. Keep a water bottle handy.",
    )


async def get_current_weather(lat: float, lon: float) -> dict[str, Any]:
    cache_key = (round(lat, 2), round(lon, 2))
    now = time.monotonic()
    cached = _CACHE.get(cache_key)
    if cached and (now - cached[0]) < _CACHE_TTL_SECONDS:
        return cached[1]

    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
        "timezone": "auto",
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(OPEN_METEO_URL, params=params)
        resp.raise_for_status()
        raw = resp.json()

    cur = raw.get("current") or {}
    temp_c = float(cur.get("temperature_2m", 0.0))
    feels_like_c = float(cur.get("apparent_temperature", temp_c))
    humidity = int(cur.get("relative_humidity_2m", 0))
    wind_kmh = float(cur.get("wind_speed_10m", 0.0))
    code = int(cur.get("weather_code", 0))
    condition = WMO_CONDITIONS.get(code, "Local conditions")
    tip_level, tip_text = _health_comfort_tip(temp_c, feels_like_c, humidity, code)

    result = {
        "lat": lat,
        "lon": lon,
        "temperature_c": round(temp_c, 1),
        "temperature_f": round((temp_c * 9 / 5) + 32, 1),
        "feels_like_c": round(feels_like_c, 1),
        "humidity_pct": humidity,
        "wind_kmh": round(wind_kmh, 1),
        "weather_code": code,
        "condition": condition,
        "observed_at": cur.get("time"),
        "timezone": raw.get("timezone"),
        "advisory_level": tip_level,
        "health_advisory": tip_text,
        "source": "Open-Meteo live weather",
    }
    _CACHE[cache_key] = (now, result)
    return result
