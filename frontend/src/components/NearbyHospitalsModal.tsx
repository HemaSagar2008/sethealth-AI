import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { NearbyHospitalsPanel } from './NearbyHospitalsPanel';

interface NearbyHospitalsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NearbyHospitalsModal: React.FC<NearbyHospitalsModalProps> = ({
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="hospitals-modal-title"
    >
      <div className="modal-panel wide" style={{ maxWidth: 880 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 id="hospitals-modal-title">Live Location — Nearby Hospitals Finder</h3>
            <p>Find real hospitals, clinics, and pharmacies near you via OpenStreetMap</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close nearby hospitals finder"
          >
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <NearbyHospitalsPanel />
        </div>
      </div>
    </div>
  );
};
