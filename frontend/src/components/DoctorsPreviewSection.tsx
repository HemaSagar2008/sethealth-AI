import React, { useMemo, useState } from 'react';
import { AlertCircle, MapPin, Globe, Calendar, Search, Navigation } from 'lucide-react';
import { DEMO_DOCTORS, type DemoDoctor } from '../data/siteContent';

interface DoctorsPreviewSectionProps {
  onSelectDoctorForPreview: (doctor: DemoDoctor) => void;
  onFindHospitals?: () => void;
}

export const DoctorsPreviewSection: React.FC<DoctorsPreviewSectionProps> = ({
  onSelectDoctorForPreview,
  onFindHospitals,
}) => {
  const [query, setQuery] = useState('');
  const [specialty, setSpecialty] = useState('All');
  const [location, setLocation] = useState('All');

  const specialties = useMemo(
    () => ['All', ...Array.from(new Set(DEMO_DOCTORS.map((d) => d.specialty)))],
    []
  );

  const locations = useMemo(
    () => ['All', ...Array.from(new Set(DEMO_DOCTORS.map((d) => d.location)))],
    []
  );

  const filteredDoctors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_DOCTORS.filter((doc) => {
      const matchesQuery =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.location.toLowerCase().includes(q);
      const matchesSpecialty = specialty === 'All' || doc.specialty === specialty;
      const matchesLocation = location === 'All' || doc.location === location;
      return matchesQuery && matchesSpecialty && matchesLocation;
    });
  }, [query, specialty, location]);

  return (
    <section id="doctors" className="section">
      <div className="container">
        <div
          className="section-header"
          style={{
            maxWidth: '100%',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 20,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ maxWidth: 640 }}>
            <span className="section-label">Doctor Directory &amp; Hospitals</span>
            <h2 className="section-title">Find qualified medical support</h2>
            <p className="section-subtitle">
              Filter demo doctor records by specialty or city, or use your live
              location to find real nearby hospitals via OpenStreetMap.
            </p>
          </div>
          {onFindHospitals && (
            <button
              id="doctors-find-hospitals-btn"
              type="button"
              className="btn btn-primary"
              onClick={onFindHospitals}
            >
              <Navigation size={16} aria-hidden="true" />
              Find Nearby Hospitals (Live)
            </button>
          )}
        </div>

        <div className="demo-banner" role="note">
          <AlertCircle size={18} aria-hidden="true" />
          <span>
            <strong>Demo Records Notice:</strong> All profiles below are clearly
            labelled sample records for interface demonstration. They are not
            real doctors. Verified practitioner data will replace these records
            before production launch.
          </span>
        </div>

        <div className="doctors-filter-bar">
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#627d98',
              }}
            />
            <input
              id="doctor-search-input"
              type="text"
              className="form-input"
              style={{ paddingLeft: 38 }}
              placeholder="Search specialty, city, or demo name..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search demo doctors"
            />
          </div>

          <select
            id="doctor-specialty-filter"
            className="form-select"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            aria-label="Filter by specialty"
          >
            {specialties.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Specialties' : s}
              </option>
            ))}
          </select>

          <select
            id="doctor-location-filter"
            className="form-select"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            aria-label="Filter by city"
          >
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc === 'All' ? 'All Cities' : loc}
              </option>
            ))}
          </select>
        </div>

        {filteredDoctors.length === 0 ? (
          <div className="empty-state">
            <p>No demo records match your current filters.</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginTop: 12 }}
              onClick={() => {
                setQuery('');
                setSpecialty('All');
                setLocation('All');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="doctors-grid">
            {filteredDoctors.map((doc) => (
              <article key={doc.id} className="doctor-card">
                <div className="doctor-header">
                  <div className="doctor-avatar" aria-hidden="true">
                    {doc.initials}
                  </div>
                  <span className="demo-pill">Demo Record</span>
                </div>
                <h3>{doc.name}</h3>
                <p className="doctor-specialty">{doc.specialty}</p>
                <div className="doctor-meta">
                  <span className="doctor-meta-item">
                    <MapPin size={15} aria-hidden="true" />
                    {doc.location} · {doc.clinicLabel}
                  </span>
                  <span className="doctor-meta-item">
                    <Globe size={15} aria-hidden="true" />
                    {doc.languages}
                  </span>
                  <span className="doctor-meta-item">
                    <Calendar size={15} aria-hidden="true" />
                    Sample experience: {doc.experienceYears} years
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm btn-block"
                  onClick={() => onSelectDoctorForPreview(doc)}
                >
                  Request Appointment Preview
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
