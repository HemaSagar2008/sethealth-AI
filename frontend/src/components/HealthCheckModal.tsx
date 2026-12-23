import React, { useEffect, useMemo, useState } from 'react';
import { X, AlertTriangle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import {
  CONDITION_OPTIONS,
  EMERGENCY_SYMPTOMS,
  MEDICAL_DISCLAIMER,
  SYMPTOM_OPTIONS,
} from '../data/siteContent';
import { apiRequest, type RiskResult } from '../lib/api';
import { RiskMeter } from './RiskMeter';

interface HealthCheckModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAssessmentSaved?: (result: RiskResult) => void;
  onAskAssistant?: (question: string) => void;
}

type FieldErrors = Partial<Record<string, string>>;

export const HealthCheckModal: React.FC<HealthCheckModalProps> = ({
  isOpen,
  onClose,
  onAssessmentSaved,
  onAskAssistant,
}) => {
  const [age, setAge] = useState('');
  const [sex, setSex] = useState<'Female' | 'Male' | 'Other'>('Female');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [fastingGlucose, setFastingGlucose] = useState('');
  const [hba1c, setHba1c] = useState('');
  const [familyHistory, setFamilyHistory] = useState<
    'No' | 'One parent/sibling' | 'Multiple relatives' | 'Unsure'
  >('No');
  const [activityLevel, setActivityLevel] = useState<'Low' | 'Moderate' | 'High'>('Moderate');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [emergencyFlags, setEmergencyFlags] = useState<string[]>([]);
  const [conditions, setConditions] = useState<string[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RiskResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const bmi = useMemo(() => {
    const h = Number(heightCm);
    const w = Number(weightKg);
    if (!h || !w || h < 100 || h > 250 || w < 25 || w > 300) return null;
    const meters = h / 100;
    return (w / (meters * meters)).toFixed(1);
  }, [heightCm, weightKg]);

  if (!isOpen) return null;

  const toggleItem = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    item: string
  ) => {
    setter(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError('');
    const next: FieldErrors = {};

    const ageNum = Number(age);
    if (!age || Number.isNaN(ageNum) || ageNum < 18 || ageNum > 110) {
      next.age = 'Enter an age between 18 and 110 years.';
    }
    const hNum = Number(heightCm);
    if (!heightCm || Number.isNaN(hNum) || hNum < 100 || hNum > 250) {
      next.heightCm = 'Enter height between 100 and 250 cm.';
    }
    const wNum = Number(weightKg);
    if (!weightKg || Number.isNaN(wNum) || wNum < 25 || wNum > 300) {
      next.weightKg = 'Enter weight between 25 and 300 kg.';
    }
    const sysNum = Number(systolic);
    if (!systolic || Number.isNaN(sysNum) || sysNum < 70 || sysNum > 260) {
      next.systolic = 'Enter systolic BP between 70 and 260 mmHg.';
    }
    const diaNum = Number(diastolic);
    if (!diastolic || Number.isNaN(diaNum) || diaNum < 40 || diaNum > 160) {
      next.diastolic = 'Enter diastolic BP between 40 and 160 mmHg.';
    } else if (!next.systolic && diaNum >= sysNum) {
      next.diastolic = 'Diastolic BP must be lower than systolic BP.';
    }
    const glucNum = Number(fastingGlucose);
    if (!fastingGlucose || Number.isNaN(glucNum) || glucNum < 40 || glucNum > 600) {
      next.fastingGlucose = 'Enter fasting glucose between 40 and 600 mg/dL.';
    }
    if (hba1c.trim() !== '') {
      const a1cNum = Number(hba1c);
      if (Number.isNaN(a1cNum) || a1cNum < 3.5 || a1cNum > 20) {
        next.hba1c = 'If provided, enter HbA1c between 3.5% and 20%.';
      }
    }

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const res = await apiRequest<RiskResult>('/api/assessments/predict', {
        method: 'POST',
        body: JSON.stringify({
          age: ageNum,
          sex,
          height_cm: hNum,
          weight_kg: wNum,
          systolic_bp: sysNum,
          diastolic_bp: diaNum,
          fasting_glucose: glucNum,
          hba1c: hba1c.trim() ? Number(hba1c) : null,
          family_history: familyHistory,
          physical_activity: activityLevel,
          symptoms,
          emergency_symptoms: emergencyFlags,
          existing_conditions: conditions,
        }),
      });
      setResult(res);
      if (res.saved && onAssessmentSaved) {
        onAssessmentSaved(res);
      }
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Could not reach the risk prediction service.'
      );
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
      aria-labelledby="health-check-title"
    >
      <div className="modal-panel wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 id="health-check-title">Type 2 Diabetes Risk Assessment</h3>
            <p>Calibrated Logistic Regression screening model (Pima public benchmark)</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close health check form"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {(emergencyFlags.length > 0 || result?.emergency_flagged) && (
            <div className="alert-box alert-danger" role="alert">
              <AlertTriangle size={18} aria-hidden="true" />
              <div>
                <strong>Seek Urgent Medical Care Immediately.</strong>{' '}
                {result?.emergency_message ??
                  `Potential emergency symptoms reported (${emergencyFlags.join(', ')}). Call 112 or 108 immediately.`}
              </div>
            </div>
          )}

          {result ? (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  marginBottom: 10,
                }}
              >
                <div>
                  <span className={`risk-badge ${result.risk_category}`}>
                    {result.risk_category} Estimated Risk
                  </span>
                </div>
                <div style={{ fontSize: '0.9rem', color: '#486581' }}>
                  Calibrated probability:{' '}
                  <strong style={{ color: '#123b63', fontSize: '1.1rem' }}>
                    {(result.estimated_probability * 100).toFixed(1)}%
                  </strong>
                  {' · '}BMI <strong>{result.bmi.toFixed(1)} kg/m²</strong>
                </div>
              </div>

              <RiskMeter
                probability={result.estimated_probability}
                lowMedThreshold={result.threshold_low_medium}
                medHighThreshold={result.threshold_medium_high}
              />

              <div
                className={`alert-box ${
                  result.risk_category === 'high'
                    ? 'alert-danger'
                    : result.risk_category === 'medium'
                    ? 'alert-warning'
                    : 'alert-success'
                }`}
              >
                <Info size={17} aria-hidden="true" />
                <span>{result.explanation}</span>
              </div>

              {result.saved && (
                <div className="alert-box alert-success" role="status">
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <span>
                    Saved to your personal assessment history (ID #{result.assessment_id}).
                  </span>
                </div>
              )}

              <h4 style={{ fontSize: '0.96rem', marginBottom: 6 }}>
                Factors influencing this estimate
              </h4>
              <div className="factors-grid" style={{ marginBottom: 18 }}>
                {result.factors.map((f) => (
                  <div key={f.feature} className="factor-item">
                    <div className="factor-item-top">
                      <span className="factor-item-title">
                        {f.label}: {f.user_value}
                      </span>
                      <span className={`factor-pill ${f.impact}`}>{f.impact}</span>
                    </div>
                    <p>{f.note}</p>
                  </div>
                ))}
              </div>

              <h4 style={{ fontSize: '0.96rem', marginBottom: 6 }}>
                Recommended next steps
              </h4>
              <ul
                style={{
                  margin: '0 0 16px 18px',
                  padding: 0,
                  fontSize: '0.89rem',
                  color: '#486581',
                  lineHeight: 1.6,
                }}
              >
                {result.next_steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>

              <p style={{ fontSize: '0.8rem', color: '#627d98', marginBottom: 16 }}>
                {result.disclaimer || MEDICAL_DISCLAIMER}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setResult(null)}
                >
                  Run Another Check
                </button>
                {onAskAssistant && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      onClose();
                      onAskAssistant(
                        `Explain my ${result.risk_category} estimated diabetes risk result (${(
                          result.estimated_probability * 100
                        ).toFixed(1)}% probability) and what questions I should ask my doctor.`
                      );
                    }}
                  >
                    Ask AI Health Assistant About This
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              {apiError && (
                <div className="alert-box alert-danger" role="alert">
                  <AlertTriangle size={17} aria-hidden="true" />
                  <span>{apiError}</span>
                </div>
              )}

              <div className="form-row-3">
                <div className="form-group">
                  <label htmlFor="hc-age" className="form-label">
                    Age <span className="form-unit">years</span>
                  </label>
                  <input
                    id="hc-age"
                    type="number"
                    min={18}
                    max={110}
                    className={`form-input ${errors.age ? 'invalid' : ''}`}
                    placeholder="e.g., 38"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                  />
                  {errors.age && <span className="form-error">{errors.age}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="hc-sex" className="form-label">
                    Sex
                  </label>
                  <select
                    id="hc-sex"
                    className="form-select"
                    value={sex}
                    onChange={(e) =>
                      setSex(e.target.value as 'Female' | 'Male' | 'Other')
                    }
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="hc-family" className="form-label">
                    Family History
                  </label>
                  <select
                    id="hc-family"
                    className="form-select"
                    value={familyHistory}
                    onChange={(e) =>
                      setFamilyHistory(
                        e.target.value as
                          | 'No'
                          | 'One parent/sibling'
                          | 'Multiple relatives'
                          | 'Unsure'
                      )
                    }
                  >
                    <option value="No">No known history</option>
                    <option value="One parent/sibling">One parent / sibling</option>
                    <option value="Multiple relatives">Multiple relatives</option>
                    <option value="Unsure">Unsure</option>
                  </select>
                </div>
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label htmlFor="hc-height" className="form-label">
                    Height <span className="form-unit">cm</span>
                  </label>
                  <input
                    id="hc-height"
                    type="number"
                    min={100}
                    max={250}
                    className={`form-input ${errors.heightCm ? 'invalid' : ''}`}
                    placeholder="e.g., 168"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                  />
                  {errors.heightCm && (
                    <span className="form-error">{errors.heightCm}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="hc-weight" className="form-label">
                    Weight <span className="form-unit">kg</span>
                  </label>
                  <input
                    id="hc-weight"
                    type="number"
                    step="0.1"
                    min={25}
                    max={300}
                    className={`form-input ${errors.weightKg ? 'invalid' : ''}`}
                    placeholder="e.g., 72"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                  />
                  {errors.weightKg && (
                    <span className="form-error">{errors.weightKg}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="hc-activity" className="form-label">
                    Physical Activity
                  </label>
                  <select
                    id="hc-activity"
                    className="form-select"
                    value={activityLevel}
                    onChange={(e) =>
                      setActivityLevel(e.target.value as 'Low' | 'Moderate' | 'High')
                    }
                  >
                    <option value="Low">Low (sedentary)</option>
                    <option value="Moderate">Moderate (150 min/wk)</option>
                    <option value="High">High (vigorous)</option>
                  </select>
                </div>
              </div>

              {bmi && (
                <div className="bmi-preview">
                  <span>Live calculated Body Mass Index (BMI)</span>
                  <span className="bmi-value">{bmi} kg/m²</span>
                </div>
              )}

              <div className="form-row-3">
                <div className="form-group">
                  <label htmlFor="hc-sys" className="form-label">
                    Systolic BP <span className="form-unit">mmHg</span>
                  </label>
                  <input
                    id="hc-sys"
                    type="number"
                    min={70}
                    max={260}
                    className={`form-input ${errors.systolic ? 'invalid' : ''}`}
                    placeholder="e.g., 120"
                    value={systolic}
                    onChange={(e) => setSystolic(e.target.value)}
                  />
                  {errors.systolic && (
                    <span className="form-error">{errors.systolic}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="hc-dia" className="form-label">
                    Diastolic BP <span className="form-unit">mmHg</span>
                  </label>
                  <input
                    id="hc-dia"
                    type="number"
                    min={40}
                    max={160}
                    className={`form-input ${errors.diastolic ? 'invalid' : ''}`}
                    placeholder="e.g., 80"
                    value={diastolic}
                    onChange={(e) => setDiastolic(e.target.value)}
                  />
                  {errors.diastolic && (
                    <span className="form-error">{errors.diastolic}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="hc-glucose" className="form-label">
                    Fasting Glucose <span className="form-unit">mg/dL</span>
                  </label>
                  <input
                    id="hc-glucose"
                    type="number"
                    min={40}
                    max={600}
                    className={`form-input ${errors.fastingGlucose ? 'invalid' : ''}`}
                    placeholder="e.g., 95"
                    value={fastingGlucose}
                    onChange={(e) => setFastingGlucose(e.target.value)}
                  />
                  {errors.fastingGlucose && (
                    <span className="form-error">{errors.fastingGlucose}</span>
                  )}
                </div>
              </div>

              <div className="form-group" style={{ maxWidth: 260 }}>
                <label htmlFor="hc-hba1c" className="form-label">
                  HbA1c (Optional) <span className="form-unit">%</span>
                </label>
                <input
                  id="hc-hba1c"
                  type="number"
                  step="0.1"
                  min={3.5}
                  max={20}
                  className={`form-input ${errors.hba1c ? 'invalid' : ''}`}
                  placeholder="e.g., 5.6"
                  value={hba1c}
                  onChange={(e) => setHba1c(e.target.value)}
                />
                {errors.hba1c && <span className="form-error">{errors.hba1c}</span>}
              </div>

              <div className="form-group">
                <span className="form-label">Common Symptoms (optional)</span>
                <div className="chips-group">
                  {SYMPTOM_OPTIONS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`chip-toggle ${symptoms.includes(item) ? 'selected' : ''}`}
                      onClick={() => toggleItem(symptoms, setSymptoms, item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <span className="form-label">Emergency Warning Check</span>
                <div className="chips-group">
                  {EMERGENCY_SYMPTOMS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`chip-toggle ${emergencyFlags.includes(item) ? 'selected' : ''}`}
                      style={
                        emergencyFlags.includes(item)
                          ? {
                              backgroundColor: '#fee2e2',
                              borderColor: '#b91c1c',
                              color: '#b91c1c',
                            }
                          : undefined
                      }
                      onClick={() =>
                        toggleItem(emergencyFlags, setEmergencyFlags, item)
                      }
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <span className="form-label">Existing Health Conditions (optional)</span>
                <div className="chips-group">
                  {CONDITION_OPTIONS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`chip-toggle ${conditions.includes(item) ? 'selected' : ''}`}
                      onClick={() => toggleItem(conditions, setConditions, item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="modal-footer" style={{ margin: '18px -26px -24px' }}>
                <button type="button" className="btn btn-secondary" onClick={onClose}>
                  Cancel
                </button>
                <button
                  id="hc-submit-btn"
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} />
                      Analyzing...
                    </>
                  ) : (
                    'Estimate Diabetes Risk'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
