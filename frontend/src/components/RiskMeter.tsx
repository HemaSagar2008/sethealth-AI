import React from 'react';

interface RiskMeterProps {
  probability: number;
  lowMedThreshold: number;
  medHighThreshold: number;
}

/**
 * Dynamically aligns gradient color zones and cutoff markers directly to the
 * model's actual recall-validated thresholds (0–100%).
 */
export const RiskMeter: React.FC<RiskMeterProps> = ({
  probability,
  lowMedThreshold,
  medHighThreshold,
}) => {
  const probPct = Math.min(98, Math.max(2, probability * 100));
  const lmPct = Math.min(85, Math.max(5, lowMedThreshold * 100));
  const mhPct = Math.min(95, Math.max(lmPct + 5, medHighThreshold * 100));

  const trackBackground = `linear-gradient(90deg, #86efac 0%, #86efac ${lmPct}%, #fcd34d ${lmPct}%, #fcd34d ${mhPct}%, #fca5a5 ${mhPct}%, #fca5a5 100%)`;

  return (
    <div className="risk-meter-wrap">
      <div className="risk-meter-track" style={{ background: trackBackground }}>
        <div
          className="risk-meter-marker"
          style={{ left: `${probPct}%` }}
          title={`Estimated probability: ${(probability * 100).toFixed(1)}%`}
        />
      </div>
      <div className="risk-meter-labels" style={{ flexWrap: 'wrap', gap: 8 }}>
        <span>
          <strong style={{ color: '#15803d' }}>Low</strong> (&lt;{' '}
          {lmPct.toFixed(1)}%)
        </span>
        <span>
          <strong style={{ color: '#b45309' }}>Medium</strong> (
          {lmPct.toFixed(1)}%–{mhPct.toFixed(1)}%)
        </span>
        <span>
          <strong style={{ color: '#b91c1c' }}>High</strong> (&ge;{' '}
          {mhPct.toFixed(1)}%)
        </span>
        <span>
          Estimate: <strong>{(probability * 100).toFixed(1)}%</strong>
        </span>
      </div>
    </div>
  );
};
