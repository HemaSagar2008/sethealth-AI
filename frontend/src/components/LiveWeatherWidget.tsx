import React, { useCallback, useEffect, useState } from 'react';
import {
  Crosshair,
  Droplets,
  Loader2,
  Thermometer,
  Wind,
  AlertTriangle,
} from 'lucide-react';
import {
  apiRequest,
  type GeocodeResult,
  type LiveWeatherResponse,
} from '../lib/api';
import { useLanguage } from '../lib/i18n';

interface LiveWeatherWidgetProps {
  externalCoords?: { lat: number; lon: number; label: string } | null;
  compact?: boolean;
}

export const LiveWeatherWidget: React.FC<LiveWeatherWidgetProps> = ({
  externalCoords,
  compact = false,
}) => {
  const { t } = useLanguage();
  const [weather, setWeather] = useState<LiveWeatherResponse | null>(null);
  const [locationLabel, setLocationLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cityDraft, setCityDraft] = useState('');

  const fetchWeather = useCallback(
    async (lat: number, lon: number, label: string) => {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest<LiveWeatherResponse>(
          `/api/weather/current?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`
        );
        setWeather(res);
        setLocationLabel(label);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to fetch live temperature right now.'
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (externalCoords) {
      void fetchWeather(
        externalCoords.lat,
        externalCoords.lon,
        externalCoords.label
      );
    }
  }, [externalCoords, fetchWeather]);

  const handleUseGps = () => {
    setError('');
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void fetchWeather(
          pos.coords.latitude,
          pos.coords.longitude,
          'Live GPS Location'
        );
      },
      (geoErr) => {
        setLoading(false);
        setError(
          geoErr.code === geoErr.PERMISSION_DENIED
            ? 'Location permission denied. Enter a city name to check live temperature.'
            : 'Could not determine live GPS location.'
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }
    );
  };

  const handleCityLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = cityDraft.trim();
    if (!q) return;
    setLoading(true);
    setError('');
    try {
      const geo = await apiRequest<GeocodeResult>(
        `/api/hospitals/geocode?q=${encodeURIComponent(q)}`
      );
      await fetchWeather(geo.lat, geo.lon, geo.display_name.split(',')[0]);
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : 'City lookup failed.');
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#f4f8fc',
        border: '1px solid #d8e4f0',
        borderRadius: 12,
        padding: compact ? '12px 14px' : '16px 18px',
        marginBottom: compact ? 12 : 16,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              backgroundColor: '#e8f2fc',
              color: '#1677d2',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Thermometer size={18} aria-hidden="true" />
          </div>
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#123b63' }}>
              {t.weatherTitle}
            </div>
            {weather ? (
              <div style={{ fontSize: '0.79rem', color: '#486581' }}>
                {locationLabel} · {weather.condition}
              </div>
            ) : (
              <div style={{ fontSize: '0.78rem', color: '#627d98' }}>
                Real-time Open-Meteo temperature (no API key, GPS never stored)
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {!externalCoords && (
            <form onSubmit={handleCityLookup} style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                className="form-input"
                style={{ width: 150, padding: '6px 10px', fontSize: '0.82rem' }}
                placeholder="City (e.g., Vizag)"
                value={cityDraft}
                onChange={(e) => setCityDraft(e.target.value)}
                aria-label="City for live temperature"
              />
              <button type="submit" className="btn btn-secondary btn-sm" disabled={loading}>
                Check
              </button>
            </form>
          )}
          <button
            id="btn-live-temp"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleUseGps}
            disabled={loading}
          >
            {loading ? (
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <Crosshair size={14} />
            )}
            {t.weatherBtn}
          </button>
        </div>
      </div>

      {error && (
        <div
          className="alert-box alert-warning"
          style={{ marginTop: 10, marginBottom: 0, padding: '8px 11px', fontSize: '0.81rem' }}
        >
          <AlertTriangle size={14} />
          <span>{error}</span>
        </div>
      )}

      {weather && (
        <div style={{ marginTop: 12 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 16,
              marginBottom: 8,
            }}
          >
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#123b63', fontFamily: 'var(--font-display)' }}>
              {weather.temperature_c}°C{' '}
              <span style={{ fontSize: '0.86rem', fontWeight: 600, color: '#627d98' }}>
                ({weather.temperature_f}°F)
              </span>
            </div>
            <span style={{ fontSize: '0.84rem', color: '#486581' }}>
              Feels like <strong>{weather.feels_like_c}°C</strong>
            </span>
            <span style={{ fontSize: '0.84rem', color: '#486581', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Droplets size={14} color="#1677d2" />
              {weather.humidity_pct}%
            </span>
            <span style={{ fontSize: '0.84rem', color: '#486581', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Wind size={14} color="#1677d2" />
              {weather.wind_kmh} km/h
            </span>
          </div>

          <div
            className={`alert-box ${
              weather.advisory_level === 'high'
                ? 'alert-danger'
                : weather.advisory_level === 'medium'
                ? 'alert-warning'
                : 'alert-success'
            }`}
            style={{ marginBottom: 0, padding: '8px 12px', fontSize: '0.82rem' }}
          >
            <span>{weather.health_advisory}</span>
          </div>
        </div>
      )}
    </div>
  );
};
