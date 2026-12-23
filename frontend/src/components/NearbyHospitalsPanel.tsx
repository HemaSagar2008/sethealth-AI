import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Search,
  Clock,
} from 'lucide-react';
import {
  apiRequest,
  type GeocodeResult,
  type NearbyHospital,
  type NearbyHospitalsResponse,
} from '../lib/api';
import { LiveWeatherWidget } from './LiveWeatherWidget';

const QUICK_CITIES = ['Bengaluru', 'Mumbai', 'New Delhi', 'Hyderabad', 'Chennai', 'Kochi'];

const userPinIcon = L.divIcon({
  className: 'sh-user-pin',
  html: '<div style="width:16px;height:16px;border-radius:50%;background:#1677d2;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(22,119,210,0.22),0 2px 8px rgba(18,59,99,0.35);"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function createHospitalIcon(selected: boolean) {
  const bg = selected ? '#b91c1c' : '#123b63';
  const size = selected ? 30 : 24;
  return L.divIcon({
    className: 'sh-hospital-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${bg};color:#fff;border:2.5px solid #fff;box-shadow:0 3px 10px rgba(18,59,99,0.35);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${selected ? 16 : 14}px;line-height:1;">+</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const NearbyHospitalsPanel: React.FC = () => {
  const [cityQuery, setCityQuery] = useState('');
  const [facilityType, setFacilityType] = useState<'hospital' | 'clinic' | 'pharmacy'>('hospital');
  const [radiusKm, setRadiusKm] = useState<number>(8);
  const [center, setCenter] = useState<{ lat: number; lon: number; label: string } | null>(null);
  const [data, setData] = useState<NearbyHospitalsResponse | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Record<string, L.Marker>>({});

  const fetchNearby = useCallback(
    async (lat: number, lon: number, label: string, radius: number, ftype: string) => {
      setLoading(true);
      setError('');
      setSelectedId(null);
      try {
        const params = new URLSearchParams({
          lat: String(lat),
          lon: String(lon),
          radius_km: String(radius),
          facility_type: ftype,
          limit: '20',
        });
        const res = await apiRequest<NearbyHospitalsResponse>(
          `/api/hospitals/nearby?${params.toString()}`
        );
        setCenter({ lat, lon, label });
        setData(res);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to fetch nearby hospitals.'
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const handleUseLiveLocation = () => {
    setError('');
    if (!navigator.geolocation) {
      setError(
        'Geolocation is not supported by your browser. Search by city or area below instead.'
      );
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        void fetchNearby(latitude, longitude, 'Your live GPS location', radiusKm, facilityType);
      },
      (geoErr) => {
        setLoading(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setError(
            'Location permission was denied. You can search any city or locality in India below.'
          );
        } else {
          setError(
            'Could not determine your GPS location. Please search your city or area below.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleCitySearch = async (queryOverride?: string) => {
    const q = (queryOverride ?? cityQuery).trim();
    if (!q) {
      setError('Enter a city, area, or PIN code to search.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const geo = await apiRequest<GeocodeResult>(
        `/api/hospitals/geocode?q=${encodeURIComponent(q)}`
      );
      setCityQuery(q);
      await fetchNearby(geo.lat, geo.lon, geo.display_name, radiusKm, facilityType);
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : 'Could not locate that place.');
    }
  };

  // Re-query when radius or facility type changes while a location is active
  const handleFilterChange = (nextRadius: number, nextType: 'hospital' | 'clinic' | 'pharmacy') => {
    setRadiusKm(nextRadius);
    setFacilityType(nextType);
    if (center) {
      void fetchNearby(center.lat, center.lon, center.label, nextRadius, nextType);
    }
  };

  // Initialize Leaflet map once container mounts with a center
  useEffect(() => {
    if (!center || !mapContainerRef.current) return;

    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [center.lat, center.lon],
        zoom: 13,
        scrollWheelZoom: false,
      });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);
      markersLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
    }

    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    markerMapRef.current = {};

    L.marker([center.lat, center.lon], { icon: userPinIcon })
      .addTo(layer)
      .bindPopup(`<strong>${escapeHtml(center.label)}</strong>`);

    const bounds = L.latLngBounds([[center.lat, center.lon]]);
    const hospitals = data?.hospitals ?? [];

    hospitals.forEach((h) => {
      const isSelected = h.id === selectedId;
      const marker = L.marker([h.lat, h.lon], {
        icon: createHospitalIcon(isSelected),
      }).addTo(layer);

      marker.bindPopup(
        `<div style="font-family:Inter,sans-serif;min-width:180px;">` +
          `<strong style="color:#123b63;font-size:13px;">${escapeHtml(h.name)}</strong><br/>` +
          `<span style="color:#486581;font-size:12px;">${h.distance_km.toFixed(2)} km away</span><br/>` +
          `<span style="color:#627d98;font-size:11px;">${escapeHtml(h.address)}</span><br/>` +
          `<a href="${escapeHtml(h.directions_url)}" target="_blank" rel="noopener noreferrer" style="color:#1677d2;font-weight:600;font-size:12px;display:inline-block;margin-top:5px;">Get Directions →</a>` +
          `</div>`
      );
      marker.on('click', () => setSelectedId(h.id));
      markerMapRef.current[h.id] = marker;
      bounds.extend([h.lat, h.lon]);
    });

    if (hospitals.length > 0 && !selectedId) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    } else if (!selectedId) {
      map.setView([center.lat, center.lon], 13);
    }

    window.setTimeout(() => map.invalidateSize(), 120);
  }, [center, data, selectedId]);

  // Cleanup map on unmount
  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  const focusHospital = (h: NearbyHospital) => {
    setSelectedId(h.id);
    const map = mapRef.current;
    const marker = markerMapRef.current[h.id];
    if (map) {
      map.setView([h.lat, h.lon], 15, { animate: true });
    }
    if (marker) {
      window.setTimeout(() => marker.openPopup(), 220);
    }
  };

  return (
    <div>
      <div className="alert-box alert-danger" style={{ marginBottom: 14 }}>
        <AlertTriangle size={17} aria-hidden="true" />
        <span>
          <strong>Emergency?</strong> Call <strong>112</strong> or <strong>108</strong> (India)
          immediately for an ambulance. Do not drive yourself if severely unwell.
        </span>
      </div>

      {/* Controls */}
      <div
        style={{
          backgroundColor: '#f4f8fc',
          border: '1px solid #d8e4f0',
          borderRadius: 12,
          padding: 16,
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <button
            id="btn-use-live-location"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleUseLiveLocation}
            disabled={loading}
          >
            {loading ? (
              <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <Crosshair size={15} />
            )}
            Use My Live Location
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleCitySearch();
            }}
            style={{ display: 'flex', gap: 8, flex: 1, minWidth: 220 }}
          >
            <div style={{ position: 'relative', flex: 1 }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#627d98',
                }}
              />
              <input
                id="hospital-city-input"
                type="text"
                className="form-input"
                style={{ paddingLeft: 34, paddingTop: 7, paddingBottom: 7, fontSize: '0.88rem' }}
                placeholder="Or search city / area (e.g., Koramangala Bengaluru)..."
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                aria-label="Search city or area"
              />
            </div>
            <button
              id="hospital-city-search-btn"
              type="submit"
              className="btn btn-secondary btn-sm"
              disabled={loading}
            >
              Find
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#486581' }}>Quick cities:</span>
            {QUICK_CITIES.map((c) => (
              <button
                key={c}
                type="button"
                className="chat-suggestion-btn"
                style={{ padding: '4px 10px', fontSize: '0.77rem' }}
                onClick={() => void handleCitySearch(`${c}, India`)}
              >
                {c}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="form-select"
              style={{ width: 'auto', padding: '5px 10px', fontSize: '0.82rem' }}
              value={facilityType}
              onChange={(e) =>
                handleFilterChange(radiusKm, e.target.value as 'hospital' | 'clinic' | 'pharmacy')
              }
              aria-label="Facility type"
            >
              <option value="hospital">Hospitals</option>
              <option value="clinic">Clinics</option>
              <option value="pharmacy">Pharmacies</option>
            </select>
            <select
              className="form-select"
              style={{ width: 'auto', padding: '5px 10px', fontSize: '0.82rem' }}
              value={radiusKm}
              onChange={(e) => handleFilterChange(Number(e.target.value), facilityType)}
              aria-label="Search radius"
            >
              <option value={3}>Within 3 km</option>
              <option value={5}>Within 5 km</option>
              <option value={8}>Within 8 km</option>
              <option value={15}>Within 15 km</option>
              <option value={25}>Within 25 km</option>
            </select>
          </div>
        </div>

        <p style={{ fontSize: '0.76rem', color: '#627d98', marginTop: 10 }}>
          Privacy: Live GPS coordinates are requested only when you click the button and are never stored in SetHealth AI&apos;s database.
        </p>
      </div>

      {error && (
        <div className="alert-box alert-warning" role="alert">
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      {!center && !loading && (
        <div className="empty-state">
          <MapPin size={28} style={{ color: '#1677d2', marginBottom: 8 }} />
          <p style={{ fontWeight: 600, color: '#123b63', marginBottom: 4 }}>
            Locate real nearby hospitals using OpenStreetMap
          </p>
          <p style={{ fontSize: '0.88rem', marginBottom: 14 }}>
            Click <strong>Use My Live Location</strong> or choose a city above to view distance-sorted hospitals on an interactive map with directions.
          </p>
          <a
            href={`https://www.google.com/maps/search/${facilityType === 'pharmacy' ? 'pharmacies' : `${facilityType}s`}+near+me`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <ExternalLink size={14} />
            Open Google Maps Search
          </a>
        </div>
      )}

      {center && (
        <>
          <LiveWeatherWidget externalCoords={center} compact />
          <div
            ref={mapContainerRef}
            style={{
              width: '100%',
              height: 310,
              borderRadius: 14,
              border: '1px solid #d8e4f0',
              overflow: 'hidden',
              marginBottom: 14,
              zIndex: 1,
            }}
            aria-label="Interactive nearby hospitals map"
          />

          {data && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: 12,
                  fontSize: '0.84rem',
                  color: '#486581',
                }}
              >
                <span>
                  Found <strong>{data.hospitals.length}</strong> real{' '}
                  {facilityType === 'pharmacy' ? 'pharmacies' : `${facilityType}s`} near{' '}
                  <strong>{center.label.split(',')[0]}</strong> ({data.source})
                </span>
                <a
                  href={data.google_maps_search_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#1677d2', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  Open in Google Maps
                  <ExternalLink size={13} />
                </a>
              </div>

              {!data.upstream_available && (
                <div className="alert-box alert-warning">
                  <AlertTriangle size={16} />
                  <span>{data.notice}</span>
                </div>
              )}

              {data.hospitals.length === 0 && data.upstream_available ? (
                <div className="empty-state">
                  <p>No named {facilityType}s found within {radiusKm} km. Try widening the radius.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 10, maxHeight: 360, overflowY: 'auto', paddingRight: 4 }}>
                  {data.hospitals.map((h) => {
                    const isSelected = h.id === selectedId;
                    return (
                      <div
                        key={h.id}
                        className="factor-item"
                        onClick={() => focusHospital(h)}
                        style={{
                          cursor: 'pointer',
                          backgroundColor: isSelected ? '#e8f2fc' : '#ffffff',
                          borderColor: isSelected ? '#1677d2' : '#d8e4f0',
                        }}
                      >
                        <div className="factor-item-top" style={{ marginBottom: 4 }}>
                          <span style={{ fontSize: '0.96rem', fontWeight: 700, color: '#123b63' }}>
                            {h.name}
                          </span>
                          <span className="phase-tag ready">{h.distance_km.toFixed(2)} km</span>
                        </div>
                        <p style={{ fontSize: '0.82rem', color: '#486581', marginBottom: 8 }}>
                          <MapPin size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                          {h.address}
                        </p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, fontSize: '0.8rem' }}>
                          {h.emergency_services === true && (
                            <span className="risk-badge high" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
                              Emergency Services
                            </span>
                          )}
                          {h.phone && (
                            <a
                              href={`tel:${h.phone}`}
                              onClick={(e) => e.stopPropagation()}
                              style={{ color: '#123b63', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <Phone size={12} />
                              {h.phone}
                            </a>
                          )}
                          {h.opening_hours && (
                            <span style={{ color: '#627d98', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Clock size={12} />
                              {h.opening_hours}
                            </span>
                          )}
                          <a
                            href={h.directions_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              marginLeft: 'auto',
                              color: '#1677d2',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Navigation size={13} />
                            Directions
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <p style={{ fontSize: '0.75rem', color: '#627d98', marginTop: 10 }}>
                {data.notice}
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
};
