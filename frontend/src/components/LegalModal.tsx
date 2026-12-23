import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { MEDICAL_DISCLAIMER } from '../data/siteContent';

interface LegalModalProps {
  isOpen: boolean;
  initialTab: 'privacy' | 'disclaimer';
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  initialTab,
  onClose,
}) => {
  const [tab, setTab] = useState<'privacy' | 'disclaimer'>(initialTab);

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
      aria-labelledby="legal-modal-title"
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 id="legal-modal-title">
              {tab === 'privacy' ? 'Privacy Policy' : 'Medical Disclaimer'}
            </h3>
            <p>Transparency, privacy, and medical safety commitments</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close legal modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="tabs-bar">
            <button
              type="button"
              className={`tab-btn ${tab === 'disclaimer' ? 'active' : ''}`}
              onClick={() => setTab('disclaimer')}
            >
              Medical Disclaimer
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'privacy' ? 'active' : ''}`}
              onClick={() => setTab('privacy')}
            >
              Privacy Policy
            </button>
          </div>

          {tab === 'disclaimer' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.92rem', color: '#486581', lineHeight: 1.65 }}>
              <div className="alert-box alert-info" style={{ marginBottom: 4 }}>
                <span>{MEDICAL_DISCLAIMER}</span>
              </div>
              <p>
                Machine-learning risk estimates (to be added in Phase 5 using the
                public Pima Indians Diabetes dataset) are statistical educational
                indicators, never a confirmed medical diagnosis.
              </p>
              <p>
                For high-risk results or concerning symptoms, seek prompt
                evaluation by a qualified physician. For emergencies in India,
                call <strong>112</strong> or <strong>108</strong> immediately.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.92rem', color: '#486581', lineHeight: 1.65 }}>
              <p>
                <strong>Phase 1 Local Build:</strong> All form inputs stay solely
                inside your browser session during this frontend phase. Nothing is
                stored on a server or transmitted to third parties.
              </p>
              <p>
                <strong>Upcoming Backend Controls:</strong> Phases 2–10 will
                implement hashed credentials, protected FastAPI endpoints,
                role-based database access controls, and environment-variable
                API key storage.
              </p>
              <p>
                <strong>Public Training Data Only:</strong> No real patient
                records are used to train machine-learning models.
              </p>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            Understood
          </button>
        </div>
      </div>
    </div>
  );
};
