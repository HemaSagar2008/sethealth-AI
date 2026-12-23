import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Info,
  Loader2,
  MessageSquare,
  Search,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import {
  apiRequest,
  type ReferenceCondition,
  type SymptomCatalog,
  type SymptomCompareResponse,
} from '../lib/api';

interface SymptomCheckerPanelProps {
  onAskAssistant?: (prompt: string) => void;
}

export const SymptomCheckerPanel: React.FC<SymptomCheckerPanelProps> = ({
  onAskAssistant,
}) => {
  const [subTab, setSubTab] = useState<'compare' | 'browse'>('compare');
  const [catalog, setCatalog] = useState<SymptomCatalog | null>(null);
  const [conditions, setConditions] = useState<ReferenceCondition[]>([]);
  const [loadError, setLoadError] = useState('');

  // Comparison state
  const [redFlagIds, setRedFlagIds] = useState<string[]>([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [symptomSearch, setSymptomSearch] = useState('');
  const [freeText, setFreeText] = useState('');
  const [duration, setDuration] = useState('1–3 days');
  const [severity, setSeverity] = useState('Moderate');
  const [ageGroup, setAgeGroup] = useState('Adult (18–64)');
  const [contextTags, setContextTags] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const [result, setResult] = useState<SymptomCompareResponse | null>(null);

  // Browse state
  const [browseQuery, setBrowseQuery] = useState('');
  const [browseCategory, setBrowseCategory] = useState('All');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<SymptomCatalog>('/api/symptoms/catalog'),
      apiRequest<ReferenceCondition[]>('/api/symptoms/conditions'),
    ])
      .then(([cat, conds]) => {
        if (!active) return;
        setCatalog(cat);
        setConditions(conds);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load symptom reference guide.'
        );
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredChips = useMemo(() => {
    const chips = catalog?.suggested_symptoms ?? [];
    const q = symptomSearch.trim().toLowerCase();
    return q ? chips.filter((c) => c.toLowerCase().includes(q)) : chips;
  }, [catalog, symptomSearch]);

  const filteredConditions = useMemo(() => {
    const q = browseQuery.trim().toLowerCase();
    return conditions.filter((c) => {
      const catOk = browseCategory === 'All' || c.category === browseCategory;
      const qOk =
        !q ||
        c.condition_name.toLowerCase().includes(q) ||
        c.symptoms_text.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [conditions, browseQuery, browseCategory]);

  const toggle = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const runCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    setComparing(true);
    setLoadError('');
    try {
      const res = await apiRequest<SymptomCompareResponse>('/api/symptoms/compare', {
        method: 'POST',
        body: JSON.stringify({
          selected_symptoms: selectedSymptoms,
          free_text: freeText,
          red_flag_ids: redFlagIds,
          duration,
          severity,
          age_group: ageGroup,
          context_tags: contextTags,
          top_k: 6,
        }),
      });
      setResult(res);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Symptom comparison failed.'
      );
    } finally {
      setComparing(false);
    }
  };

  const resetAll = () => {
    setRedFlagIds([]);
    setSelectedSymptoms([]);
    setFreeText('');
    setContextTags([]);
    setSymptomSearch('');
    setResult(null);
  };

  if (loadError && !catalog) {
    return (
      <div className="alert-box alert-danger" role="alert">
        <AlertTriangle size={17} />
        <span>{loadError}</span>
      </div>
    );
  }

  if (!catalog) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 28, color: '#486581' }}>
        <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
        Loading 64-condition SetHealth AI reference guide...
      </div>
    );
  }

  return (
    <div>
      <div className="tabs-bar" role="tablist" aria-label="Symptom reference mode">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'compare'}
          className={`tab-btn ${subTab === 'compare' ? 'active' : ''}`}
          onClick={() => setSubTab('compare')}
        >
          <Stethoscope size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          Compare Symptoms
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'browse'}
          className={`tab-btn ${subTab === 'browse' ? 'active' : ''}`}
          onClick={() => setSubTab('browse')}
        >
          <BookOpen size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          Browse All {catalog.total_conditions} Conditions
        </button>
      </div>

      <div className="alert-box alert-info" style={{ marginBottom: 16 }}>
        <Info size={16} aria-hidden="true" />
        <span style={{ fontSize: '0.84rem' }}>
          <strong>Source:</strong> {catalog.metadata.title} ({catalog.metadata.prepared_on}, v{catalog.metadata.version} — {catalog.total_conditions} conditions across {catalog.categories.length} categories). Educational overlap only — <strong>never a confirmed diagnosis.</strong>
        </span>
      </div>

      {subTab === 'browse' ? (
        <div>
          <div className="form-row" style={{ marginBottom: 16 }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#627d98',
                }}
              />
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: 36 }}
                placeholder="Search condition or symptom (e.g., Dengue, cough, jaundice)..."
                value={browseQuery}
                onChange={(e) => setBrowseQuery(e.target.value)}
                aria-label="Search reference conditions"
              />
            </div>
            <select
              className="form-select"
              value={browseCategory}
              onChange={(e) => setBrowseCategory(e.target.value)}
              aria-label="Filter by body system category"
            >
              <option value="All">All Categories ({catalog.total_conditions})</option>
              {catalog.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {filteredConditions.map((c) => (
              <div key={c.condition_id} className="factor-item" style={{ backgroundColor: '#ffffff' }}>
                <div className="factor-item-top" style={{ marginBottom: 6 }}>
                  <span style={{ fontSize: '1rem', fontWeight: 700, color: '#123b63' }}>
                    {c.condition_name}
                  </span>
                  <span className="phase-tag">{c.category}</span>
                </div>
                <p style={{ marginBottom: 5 }}>
                  <strong>Typical symptoms:</strong> {c.symptoms_text}
                </p>
                <p style={{ marginBottom: 5 }}>
                  <strong>Risk factors / causes:</strong> {c.risk_factors}
                </p>
                <p style={{ marginBottom: 5 }}>
                  <strong>Possible complications:</strong> {c.complications}
                </p>
                <p style={{ color: '#123b63' }}>
                  <strong>When to seek care:</strong> {c.care_guidance}
                </p>
              </div>
            ))}
            {filteredConditions.length === 0 && (
              <div className="empty-state">No reference conditions match your search.</div>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={runCompare} noValidate>
          {/* Step 1: Red-Flag-First Triage (PDF Page 2) */}
          <div
            style={{
              backgroundColor: redFlagIds.length > 0 ? '#fee2e2' : '#fff8eb',
              border: `1px solid ${redFlagIds.length > 0 ? '#fca5a5' : '#fcd34d'}`,
              borderRadius: 12,
              padding: 16,
              marginBottom: 18,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <ShieldAlert size={18} color={redFlagIds.length > 0 ? '#b91c1c' : '#b45309'} />
              <strong style={{ color: redFlagIds.length > 0 ? '#991b1b' : '#92400e', fontSize: '0.94rem' }}>
                Step 1 — Check Emergency Warning Signs First
              </strong>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#486581', marginBottom: 10 }}>
              If any apply, stop routine comparison and call <strong>112</strong> or <strong>108</strong> (India) immediately.
            </p>
            <div style={{ display: 'grid', gap: 6 }}>
              {catalog.emergency_red_flags.map((rf) => {
                const checked = redFlagIds.includes(rf.id);
                return (
                  <label
                    key={rf.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                      fontSize: '0.83rem',
                      color: checked ? '#991b1b' : '#334e68',
                      cursor: 'pointer',
                      fontWeight: checked ? 600 : 400,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(redFlagIds, setRedFlagIds, rf.id)}
                      style={{ marginTop: 3 }}
                    />
                    <span>{rf.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {result?.triage_level === 'emergency' ? (
            <div className="alert-box alert-danger" role="alert" style={{ flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={20} />
                <strong style={{ fontSize: '1rem' }}>Emergency — Act Immediately (Call 112 / 108)</strong>
              </div>
              <p style={{ margin: 0 }}>{result.emergency_warning}</p>
              <ul style={{ margin: '4px 0 6px 18px', padding: 0 }}>
                {result.triggered_red_flags.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetAll} style={{ alignSelf: 'flex-start' }}>
                Reset Form
              </button>
            </div>
          ) : (
            <>
              {/* Step 2: Select Symptoms */}
              <div className="form-group">
                <div className="form-label">
                  <span>Step 2 — Select Your Symptoms ({selectedSymptoms.length} selected)</span>
                </div>
                <input
                  type="text"
                  className="form-input"
                  style={{ marginBottom: 10 }}
                  placeholder="Filter symptom chips (e.g., fever, rash, urine, cough, pain)..."
                  value={symptomSearch}
                  onChange={(e) => setSymptomSearch(e.target.value)}
                />
                <div className="chips-group" style={{ maxHeight: 170, overflowY: 'auto', paddingBottom: 4 }}>
                  {filteredChips.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      className={`chip-toggle ${selectedSymptoms.includes(sym) ? 'selected' : ''}`}
                      onClick={() => toggle(selectedSymptoms, setSelectedSymptoms, sym)}
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="sc-freetext" className="form-label">
                  Describe any other symptoms in plain words (optional)
                </label>
                <textarea
                  id="sc-freetext"
                  className="form-textarea"
                  style={{ minHeight: 74 }}
                  placeholder="e.g., Pain behind my eyes, loose motions, yellow eyes, burning when peeing, morning joint stiffness..."
                  value={freeText}
                  onChange={(e) => setFreeText(e.target.value)}
                />
              </div>

              {/* Step 3: Duration, Severity, Age & Context */}
              <div className="form-row-3">
                <div className="form-group">
                  <label htmlFor="sc-duration" className="form-label">Onset / Duration</label>
                  <select
                    id="sc-duration"
                    className="form-select"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  >
                    <option value="< 24 hours">Less than 24 hours</option>
                    <option value="1–3 days">1–3 days</option>
                    <option value="4–14 days">4–14 days</option>
                    <option value="2–3+ weeks">2–3+ weeks</option>
                    <option value="Months / gradual">Months / gradual</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="sc-severity" className="form-label">Severity</label>
                  <select
                    id="sc-severity"
                    className="form-select"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                  >
                    <option value="Mild">Mild</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Severe">Severe</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="sc-age" className="form-label">Age Group</label>
                  <select
                    id="sc-age"
                    className="form-select"
                    value={ageGroup}
                    onChange={(e) => setAgeGroup(e.target.value)}
                  >
                    <option value="Child (<18)">Child (&lt; 18)</option>
                    <option value="Adult (18–64)">Adult (18–64)</option>
                    <option value="Older adult (65+)">Older adult (65+)</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <span className="form-label">Relevant Context / Exposures (optional)</span>
                <div className="chips-group">
                  {catalog.context_options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`chip-toggle ${contextTags.includes(opt.id) ? 'selected' : ''}`}
                      onClick={() => toggle(contextTags, setContextTags, opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {loadError && (
                <div className="alert-box alert-danger" role="alert">
                  <AlertTriangle size={16} />
                  <span>{loadError}</span>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
                <button
                  id="symptom-compare-submit"
                  type="submit"
                  className="btn btn-primary"
                  disabled={comparing}
                >
                  {comparing ? (
                    <>
                      <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                      Comparing...
                    </>
                  ) : (
                    'Compare Against Reference Guide'
                  )}
                </button>
                <button type="button" className="btn btn-secondary" onClick={resetAll}>
                  Clear
                </button>
              </div>
            </>
          )}

          {/* Results */}
          {result && !result.routine_scoring_stopped && (
            <div>
              {result.special_population_note && (
                <div className="alert-box alert-warning">
                  <AlertTriangle size={17} />
                  <span>{result.special_population_note}</span>
                </div>
              )}

              <div className="alert-box alert-info">
                <Info size={17} />
                <span>{result.uncertainty_note}</span>
              </div>

              {result.possible_conditions.length === 0 ? (
                <div className="empty-state">
                  <p>No specific reference entries matched those inputs closely. Try adding more details or consult a clinician.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {result.possible_conditions.map((item, idx) => (
                    <article
                      key={item.condition_id}
                      className="panel-card"
                      style={{ marginBottom: 0, padding: 18 }}
                    >
                      <div className="panel-card-header" style={{ marginBottom: 8 }}>
                        <div>
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#627d98', marginRight: 8 }}>
                            #{idx + 1}
                          </span>
                          <h3 style={{ display: 'inline', fontSize: '1.08rem' }}>
                            {item.condition_name}
                          </h3>
                          <div style={{ fontSize: '0.8rem', color: '#627d98', marginTop: 2 }}>
                            {item.category} · {item.typical_onset_duration}
                          </div>
                        </div>
                        <span
                          className={`risk-badge ${
                            item.overlap_level === 'strong'
                              ? 'high'
                              : item.overlap_level === 'moderate'
                              ? 'medium'
                              : 'low'
                          }`}
                        >
                          {item.overlap_label}
                        </span>
                      </div>

                      {item.matched_symptoms.length > 0 && (
                        <p style={{ fontSize: '0.85rem', color: '#102a43', marginBottom: 6 }}>
                          <strong>Matched symptoms:</strong> {item.matched_symptoms.join(', ')}
                        </p>
                      )}
                      {item.other_typical_symptoms.length > 0 && (
                        <p style={{ fontSize: '0.84rem', color: '#486581', marginBottom: 6 }}>
                          <strong>Other typical features (ask a doctor):</strong>{' '}
                          {item.other_typical_symptoms.join(', ')}
                        </p>
                      )}
                      <p style={{ fontSize: '0.84rem', color: '#486581', marginBottom: 6 }}>
                        <strong>Risk factors / causes:</strong> {item.risk_factors}
                      </p>
                      <p style={{ fontSize: '0.84rem', color: '#486581', marginBottom: 6 }}>
                        <strong>Possible complications:</strong> {item.complications}
                      </p>
                      <p style={{ fontSize: '0.85rem', color: '#123b63', marginBottom: 6 }}>
                        <strong>When to seek care:</strong> {item.care_guidance}
                      </p>
                      <div style={{ fontSize: '0.75rem', color: '#627d98' }}>
                        {item.source} · Reviewed {item.reviewed_on} · v{item.version}
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {onAskAssistant && result.possible_conditions.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      const summary = [...selectedSymptoms, freeText].filter(Boolean).join(', ');
                      onAskAssistant(
                        `I compared these symptoms (${summary}) against the SetHealth AI reference guide and saw overlapping educational possibilities (${result.possible_conditions
                          .slice(0, 3)
                          .map((c) => c.condition_name)
                          .join(', ')}). What questions should I ask a doctor?`
                      );
                    }}
                  >
                    <MessageSquare size={15} />
                    Ask AI Health Assistant About These Results
                  </button>
                </div>
              )}
            </div>
          )}
        </form>
      )}
    </div>
  );
};
