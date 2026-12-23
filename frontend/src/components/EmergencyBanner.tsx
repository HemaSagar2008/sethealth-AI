import React from 'react';
import { AlertTriangle, MapPin, X } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

interface EmergencyBannerProps {
  onDismiss: () => void;
  onFindHospitals?: () => void;
}

export const EmergencyBanner: React.FC<EmergencyBannerProps> = ({
  onDismiss,
  onFindHospitals,
}) => {
  const { t } = useLanguage();

  return (
    <div className="emergency-strip" role="alert">
      <div className="container emergency-strip-inner">
        <div className="emergency-strip-text" style={{ flexWrap: 'wrap', rowGap: 6 }}>
          <AlertTriangle size={15} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>
            <strong>{t.emergencyLabel}</strong> {t.emergencyText}
          </span>
          {onFindHospitals && (
            <button
              id="banner-find-hospitals-btn"
              type="button"
              onClick={onFindHospitals}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                backgroundColor: 'rgba(255,255,255,0.16)',
                border: '1px solid rgba(255,255,255,0.3)',
                color: '#ffffff',
                borderRadius: 9999,
                padding: '3px 11px',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <MapPin size={12} aria-hidden="true" />
              {t.findHospitals}
            </button>
          )}
        </div>
        <button
          type="button"
          className="emergency-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss emergency notice"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
