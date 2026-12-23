import React, { useEffect, useState } from 'react';
import { X, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { DemoDoctor } from '../data/siteContent';
import { apiRequest, type ApiAppointment, type AuthUser } from '../lib/api';

interface DoctorBookingPreviewModalProps {
  doctor: DemoDoctor | null;
  doctorDbId?: number | null;
  currentUser: AuthUser | null;
  onRequireLogin: () => void;
  onBooked?: () => void;
  onClose: () => void;
}

export const DoctorBookingPreviewModal: React.FC<DoctorBookingPreviewModalProps> = ({
  doctor,
  doctorDbId,
  currentUser,
  onRequireLogin,
  onBooked,
  onClose,
}) => {
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('10:00 AM');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState<ApiAppointment | null>(null);

  useEffect(() => {
    if (!doctor) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doctor, onClose]);

  if (!doctor) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onClose();
      onRequireLogin();
      return;
    }
    if (!date) {
      setError('Please pick a preferred date.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const targetId = doctorDbId ?? 1;
      const res = await apiRequest<ApiAppointment>('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctor_id: targetId,
          preferred_date: date,
          preferred_time: slot,
          reason: reason.trim(),
        }),
      });
      setBooked(res);
      onBooked?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save appointment request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 id="booking-modal-title">Request Appointment (Demo Record)</h3>
            <p>
              {doctor.name} · {doctor.specialty}
            </p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close appointment dialog"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="alert-box alert-warning">
            <AlertCircle size={17} aria-hidden="true" />
            <span>
              <strong>Demo Record Notice:</strong> This is a sample doctor
              profile. Submitting saves a test appointment request to the
              database for user/admin workflow verification — it does not book a
              real clinical visit.
            </span>
          </div>

          {booked ? (
            <div>
              <div className="alert-box alert-success" role="status">
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>
                  Appointment request <strong>#{booked.id}</strong> saved as{' '}
                  <strong>{booked.status.toUpperCase()}</strong> for{' '}
                  <strong>{booked.preferred_date}</strong> at{' '}
                  <strong>{booked.preferred_time}</strong>.
                </span>
              </div>
              <button type="button" className="btn btn-primary btn-block" onClick={onClose}>
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              {!currentUser && (
                <div className="alert-box alert-info">
                  <span>Please sign in to save your appointment request and track its status.</span>
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="bk-date" className="form-label">
                    Preferred Date
                  </label>
                  <input
                    id="bk-date"
                    type="date"
                    className="form-input"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="bk-slot" className="form-label">
                    Preferred Time
                  </label>
                  <select
                    id="bk-slot"
                    className="form-select"
                    value={slot}
                    onChange={(e) => setSlot(e.target.value)}
                  >
                    <option>10:00 AM</option>
                    <option>11:30 AM</option>
                    <option>02:30 PM</option>
                    <option>05:00 PM</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="bk-reason" className="form-label">
                  Brief Visit Reason (optional)
                </label>
                <textarea
                  id="bk-reason"
                  className="form-textarea"
                  style={{ minHeight: 82 }}
                  placeholder="e.g., Routine diabetes risk discussion"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>

              {error && (
                <p className="form-error" style={{ marginBottom: 12 }} role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={submitting}
              >
                {currentUser
                  ? submitting
                    ? 'Saving Request...'
                    : 'Submit Appointment Request'
                  : 'Sign In to Request Appointment'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
