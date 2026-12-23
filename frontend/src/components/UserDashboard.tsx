import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  Home,
  Info,
  LogOut,
  MapPin,
  MessageSquareHeart,
  Mic,
  MicOff,
  Plus,
  Send,
  ShieldCheck,
  Square,
  Stethoscope,
  Trash2,
  User,
  Utensils,
  Volume2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { Logo } from './Logo';
import { ChatMarkdown } from './ChatMarkdown';
import { RiskMeter } from './RiskMeter';
import { SymptomCheckerPanel } from './SymptomCheckerPanel';
import { NearbyHospitalsPanel } from './NearbyHospitalsPanel';
import { LanguageSelector } from './LanguageSelector';
import { LiveWeatherWidget } from './LiveWeatherWidget';
import { useLanguage } from '../lib/i18n';
import { useVoice } from '../lib/useVoice';
import { MEDICAL_DISCLAIMER, SUGGESTED_CHAT_QUESTIONS } from '../data/siteContent';
import {
  apiRequest,
  type ApiAppointment,
  type ApiDoctor,
  type AssessmentHistoryItem,
  type AuthUser,
  type ChatConversation,
  type ChatMessage,
  type ChatReplyEnvelope,
  type ModelInfo,
  type RecommendationsResponse,
} from '../lib/api';

interface UserDashboardProps {
  user: AuthUser;
  onUserUpdated: (user: AuthUser) => void;
  onOpenHealthCheck: () => void;
  onSelectDoctor: (doc: ApiDoctor) => void;
  onBackToSite: () => void;
  onLogout: () => void;
  refreshTick: number;
}

type UserTab =
  | 'overview'
  | 'symptoms'
  | 'hospitals'
  | 'assistant'
  | 'assessments'
  | 'diet'
  | 'appointments'
  | 'model'
  | 'profile';

export const UserDashboard: React.FC<UserDashboardProps> = ({
  user,
  onUserUpdated,
  onOpenHealthCheck,
  onSelectDoctor,
  onBackToSite,
  onLogout,
  refreshTick,
}) => {
  const { lang, languageOption, t } = useLanguage();
  const voice = useVoice(languageOption.speechLocale);
  const [autoSpeak, setAutoSpeak] = useState(false);

  const [tab, setTab] = useState<UserTab>('overview');
  const [assessments, setAssessments] = useState<AssessmentHistoryItem[]>([]);
  const [appointments, setAppointments] = useState<ApiAppointment[]>([]);
  const [doctors, setDoctors] = useState<ApiDoctor[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [aiConfigured, setAiConfigured] = useState<boolean>(false);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);

  // Diet & lifestyle state
  const [dietPref, setDietPref] = useState<string>(
    user.profile?.diet_preference || 'vegetarian'
  );
  const [allergies, setAllergies] = useState<string>(user.profile?.allergies || '');
  const [dietData, setDietData] = useState<RecommendationsResponse | null>(null);

  // Profile form state
  const [fullName, setFullName] = useState(user.full_name);
  const [age, setAge] = useState(user.profile?.age ? String(user.profile.age) : '');
  const [sex, setSex] = useState(user.profile?.sex || 'Female');
  const [heightCm, setHeightCm] = useState(
    user.profile?.height_cm ? String(user.profile.height_cm) : ''
  );
  const [weightKg, setWeightKg] = useState(
    user.profile?.weight_kg ? String(user.profile.weight_kg) : ''
  );
  const [city, setCity] = useState(user.profile?.city || '');
  const [profileStatus, setProfileStatus] = useState('');
  const [profileError, setProfileError] = useState('');

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const loadDashboardData = useCallback(async () => {
    try {
      const [aRes, apRes, dRes, cRes, stRes, mRes] = await Promise.all([
        apiRequest<AssessmentHistoryItem[]>('/api/assessments'),
        apiRequest<ApiAppointment[]>('/api/appointments'),
        apiRequest<ApiDoctor[]>('/api/doctors'),
        apiRequest<ChatConversation[]>('/api/chat/conversations'),
        apiRequest<{ ai_provider_configured: boolean }>('/api/chat/status'),
        apiRequest<ModelInfo>('/api/assessments/model-info'),
      ]);
      setAssessments(aRes);
      setAppointments(apRes);
      setDoctors(dRes);
      setConversations(cRes);
      setAiConfigured(stRes.ai_provider_configured);
      setModelInfo(mRes);
    } catch {
      // handled per section
    }
  }, []);

  const loadDiet = useCallback(async (pref: string, allergyStr: string) => {
    const params = new URLSearchParams({
      diet_preference: pref,
      allergies: allergyStr,
    });
    const res = await apiRequest<RecommendationsResponse>(
      `/api/recommendations?${params.toString()}`
    );
    setDietData(res);
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData, refreshTick]);

  useEffect(() => {
    void loadDiet(dietPref, allergies);
  }, [loadDiet, dietPref, allergies]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatSending]);

  const openConversation = async (id: number) => {
    setActiveConvId(id);
    const msgs = await apiRequest<ChatMessage[]>(
      `/api/chat/conversations/${id}/messages`
    );
    setMessages(msgs);
  };

  const startNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
    setChatDraft('');
  };

  const deleteConv = async (id: number) => {
    await apiRequest<void>(`/api/chat/conversations/${id}`, { method: 'DELETE' });
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConvId === id) startNewChat();
  };

  const sendChat = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || chatSending) return;
    voice.stopSpeaking();
    setChatSending(true);
    setChatDraft('');

    const optimisticUser: ChatMessage = {
      id: -Date.now(),
      conversation_id: activeConvId ?? 0,
      sender: 'user',
      content: trimmed,
      response_mode: 'user',
      safety_flag: null,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await apiRequest<ChatReplyEnvelope>('/api/chat/message', {
        method: 'POST',
        body: JSON.stringify({
          conversation_id: activeConvId,
          message: trimmed,
          language: lang,
        }),
      });
      setActiveConvId(res.conversation_id);
      setAiConfigured(res.ai_provider_configured);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        res.user_message,
        res.assistant_message,
      ]);
      if (autoSpeak) {
        voice.speak(String(res.assistant_message.id), res.assistant_message.content);
      }
      const updatedConvs = await apiRequest<ChatConversation[]>(
        '/api/chat/conversations'
      );
      setConversations(updatedConvs);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: -Date.now() - 1,
          conversation_id: activeConvId ?? 0,
          sender: 'assistant',
          content:
            'Safe fallback: AI Assistant service is temporarily unavailable. For urgent symptoms call 112 or 108 immediately.',
          response_mode: 'safe_fallback_error',
          safety_flag: null,
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setChatSending(false);
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileStatus('');
    setProfileError('');
    try {
      const updated = await apiRequest<AuthUser>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          full_name: fullName.trim(),
          age: age ? Number(age) : null,
          sex,
          height_cm: heightCm ? Number(heightCm) : null,
          weight_kg: weightKg ? Number(weightKg) : null,
          diet_preference: dietPref,
          allergies,
          city: city.trim() || null,
        }),
      });
      onUserUpdated(updated);
      setProfileStatus('Profile saved successfully.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Failed to save profile.');
    }
  };

  const latestAssessment = assessments[0] ?? null;

  const navItems: { id: UserTab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'symptoms', label: 'Symptom Checker', icon: Stethoscope },
    { id: 'hospitals', label: 'Nearby Hospitals', icon: MapPin },
    { id: 'assistant', label: 'AI Assistant', icon: MessageSquareHeart },
    { id: 'assessments', label: 'Assessments', icon: Activity },
    { id: 'diet', label: 'Food & Tips', icon: Utensils },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'model', label: 'ML Model Info', icon: ShieldCheck },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar" aria-label="Dashboard navigation">
        <div className="sidebar-brand">
          <Logo />
          <span className="sidebar-role-badge">Personal Health</span>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-link ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <LanguageSelector />
          <div className="sidebar-user-chip">
            <div className="sidebar-user-name">{user.full_name}</div>
            <div className="sidebar-user-email">{user.email}</div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm btn-block" onClick={onBackToSite}>
            <Home size={15} />
            Landing Page
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-block" onClick={onLogout}>
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <div className="dashboard-topbar">
          <div>
            <h1>
              {tab === 'overview' && `Welcome back, ${user.full_name.split(' ')[0]}`}
              {tab === 'symptoms' && 'Symptom Checker & 64-Condition Reference'}
              {tab === 'hospitals' && 'Nearby Hospitals (Live Location)'}
              {tab === 'assistant' && 'AI Health Assistance Bot'}
              {tab === 'assessments' && 'Health Assessment History'}
              {tab === 'diet' && 'Personalized Food & Lifestyle Tips'}
              {tab === 'appointments' && 'Doctor Directory & Appointments'}
              {tab === 'model' && 'Type 2 Diabetes ML Model Transparency'}
              {tab === 'profile' && 'Your Health Profile'}
            </h1>
            <p>
              Educational insights and preventive tracking — never a medical diagnosis.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={onOpenHealthCheck}>
            <Plus size={16} />
            New Health Check
          </button>
        </div>

        {tab === 'overview' && (
          <>
            <LiveWeatherWidget />
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-card-label">Health Assessments</div>
                <div className="stat-card-value">{assessments.length}</div>
                <div className="stat-card-sub">Saved screening checks</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-label">Latest Estimated Risk</div>
                <div className="stat-card-value" style={{ textTransform: 'capitalize' }}>
                  {latestAssessment ? latestAssessment.risk_result.risk_category : '—'}
                </div>
                <div className="stat-card-sub">
                  {latestAssessment
                    ? `${(latestAssessment.risk_result.estimated_probability * 100).toFixed(1)}% calibrated probability`
                    : 'Run your first check'}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-card-label">AI Chat Sessions</div>
                <div className="stat-card-value">{conversations.length}</div>
                <div className="stat-card-sub">
                  {aiConfigured ? 'Live AI API active' : 'Safe fallback mode'}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-card-label">Appointment Requests</div>
                <div className="stat-card-value">{appointments.length}</div>
                <div className="stat-card-sub">Demo doctor workflow</div>
              </div>
            </div>

            {latestAssessment && (
              <div className="panel-card">
                <div className="panel-card-header">
                  <h2>Latest Diabetes Risk Estimate</h2>
                  <span className={`risk-badge ${latestAssessment.risk_result.risk_category}`}>
                    {latestAssessment.risk_result.risk_category} risk
                  </span>
                </div>
                <RiskMeter
                  probability={latestAssessment.risk_result.estimated_probability}
                  lowMedThreshold={latestAssessment.risk_result.threshold_low_medium}
                  medHighThreshold={latestAssessment.risk_result.threshold_medium_high}
                />
                <p style={{ fontSize: '0.92rem', color: '#486581', marginBottom: 14 }}>
                  {latestAssessment.risk_result.explanation}
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setTab('assistant')}
                >
                  Discuss with AI Health Assistant
                </button>
              </div>
            )}

            <div className="panel-card">
              <div className="panel-card-header">
                <h3>Quick Actions</h3>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" className="btn btn-primary" onClick={onOpenHealthCheck}>
                  Start Type 2 Diabetes Check
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setTab('symptoms')}>
                  Compare Symptoms (64 Conditions)
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setTab('hospitals')}>
                  Find Nearby Hospitals
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setTab('assistant')}>
                  Open AI Health Assistant
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setTab('diet')}>
                  View Indian Food Tips
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setTab('appointments')}>
                  Request Demo Appointment
                </button>
              </div>
            </div>
          </>
        )}

        {tab === 'symptoms' && (
          <div className="panel-card">
            <SymptomCheckerPanel
              onAskAssistant={(prompt) => {
                setTab('assistant');
                void sendChat(prompt);
              }}
            />
          </div>
        )}

        {tab === 'hospitals' && (
          <div className="panel-card">
            <NearbyHospitalsPanel />
          </div>
        )}

        {tab === 'assistant' && (
          <div className="chat-workspace">
            <div className="chat-sidebar-card">
              <button
                type="button"
                className="btn btn-primary btn-sm btn-block"
                onClick={startNewChat}
              >
                <Plus size={15} />
                New Conversation
              </button>
              <div className="conv-list">
                {conversations.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: '#627d98', padding: '10px 4px' }}>
                    Your saved health chats will appear here.
                  </p>
                ) : (
                  conversations.map((c) => (
                    <div
                      key={c.id}
                      className={`conv-item ${activeConvId === c.id ? 'active' : ''}`}
                      onClick={() => void openConversation(c.id)}
                    >
                      <span className="conv-item-title">{c.title}</span>
                      <button
                        type="button"
                        className="conv-delete-btn"
                        aria-label="Delete conversation"
                        onClick={(e) => {
                          e.stopPropagation();
                          void deleteConv(c.id);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="chat-panel-card">
              <div className="panel-card-header" style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <h3>SetHealth AI Chat</h3>
                  <span className={`status-badge-inline ${aiConfigured ? 'live' : 'fallback'}`}>
                    {aiConfigured ? (
                      <>
                        <ShieldCheck size={13} />
                        Live AI API
                      </>
                    ) : (
                      <>
                        <Info size={13} />
                        Safe Fallback Mode
                      </>
                    )}
                  </span>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={startNewChat}>
                  Clear View
                </button>
              </div>

              <div
                className="alert-box alert-warning"
                style={{
                  marginBottom: 10,
                  padding: '8px 12px',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.81rem' }}>
                  <AlertTriangle size={15} />
                  <span>{t.emergencyText}</span>
                </span>
                {voice.ttsSupported && (
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={autoSpeak}
                      onChange={(e) => setAutoSpeak(e.target.checked)}
                    />
                    {t.autoSpeak}
                  </label>
                )}
              </div>

              {voice.voiceError && (
                <div className="alert-box alert-danger" style={{ padding: '7px 12px', fontSize: '0.8rem' }}>
                  <span>{voice.voiceError}</span>
                </div>
              )}

              <div className="chat-messages" style={{ flex: 1 }}>
                {messages.length === 0 && (
                  <div className="chat-msg assistant">
                    <div className="chat-msg-label">SetHealth AI</div>
                    Ask or speak about fasting blood glucose, HbA1c, blood pressure,
                    your diabetes risk estimate, symptoms, or healthy Indian meals.
                  </div>
                )}
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`chat-msg ${m.sender}`}
                    style={
                      m.safety_flag === 'emergency'
                        ? { backgroundColor: '#fee2e2', borderColor: '#b91c1c', color: '#7f1d1d' }
                        : undefined
                    }
                  >
                    <div
                      className="chat-msg-label"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <span>{m.sender === 'user' ? 'You' : 'SetHealth AI'}</span>
                      {m.sender === 'assistant' && voice.ttsSupported && (
                        <button
                          type="button"
                          onClick={() => voice.speak(String(m.id), m.content)}
                          aria-label={voice.speakingId === String(m.id) ? t.stopSpeaking : t.speak}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: voice.speakingId === String(m.id) ? '#b91c1c' : '#1677d2',
                            cursor: 'pointer',
                            padding: 2,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            fontSize: '0.72rem',
                            fontWeight: 600,
                          }}
                        >
                          {voice.speakingId === String(m.id) ? (
                            <>
                              <Square size={12} /> {t.stopSpeaking}
                            </>
                          ) : (
                            <>
                              <Volume2 size={13} /> {t.speak}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    {m.sender === 'assistant' ? (
                      <ChatMarkdown text={m.content} />
                    ) : (
                      <div style={{ whiteSpace: 'pre-wrap' }}>{m.content}</div>
                    )}
                  </div>
                ))}
                {chatSending && (
                  <div className="chat-msg assistant">
                    <div className="chat-msg-label">SetHealth AI</div>
                    <div className="chat-typing">
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="chat-suggestions">
                {SUGGESTED_CHAT_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="chat-suggestion-btn"
                    onClick={() => void sendChat(q)}
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                className="chat-composer"
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendChat(chatDraft);
                }}
              >
                <button
                  id="dashboard-chat-mic"
                  type="button"
                  className={`btn ${voice.listening ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    if (voice.listening) {
                      voice.stopListening();
                    } else {
                      voice.startListening((transcript) =>
                        setChatDraft((prev) => (prev ? `${prev} ${transcript}` : transcript))
                      );
                    }
                  }}
                  aria-label={voice.listening ? t.stopListening : t.listen}
                  title={voice.listening ? t.stopListening : `${t.listen} (${languageOption.nativeLabel})`}
                  style={
                    voice.listening
                      ? { backgroundColor: '#b91c1c', borderColor: '#b91c1c' }
                      : undefined
                  }
                >
                  {voice.listening ? <MicOff size={16} /> : <Mic size={16} />}
                </button>
                <input
                  id="dashboard-chat-input"
                  type="text"
                  className="form-input"
                  placeholder={voice.listening ? 'Listening...' : t.chatPlaceholder}
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  aria-label="Message input"
                />
                <button
                  id="dashboard-chat-send"
                  type="submit"
                  className="btn btn-primary"
                  disabled={!chatDraft.trim() || chatSending}
                  aria-label="Send message"
                >
                  <Send size={16} aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>
        )}

        {tab === 'assessments' && (
          <div className="panel-card">
            <div className="panel-card-header">
              <h2>Saved Assessments ({assessments.length})</h2>
            </div>
            {assessments.length === 0 ? (
              <div className="empty-state">
                <p>You have not completed any saved health assessments yet.</p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 12 }}
                  onClick={onOpenHealthCheck}
                >
                  Start First Health Check
                </button>
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Fasting Glucose</th>
                      <th>BMI</th>
                      <th>BP (mmHg)</th>
                      <th>Probability</th>
                      <th>Category</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assessments.map((a) => (
                      <tr key={a.id}>
                        <td>{new Date(a.created_at).toLocaleDateString()}</td>
                        <td>{a.fasting_glucose} mg/dL</td>
                        <td>{a.bmi.toFixed(1)}</td>
                        <td>
                          {a.systolic_bp}/{a.diastolic_bp}
                        </td>
                        <td>{(a.risk_result.estimated_probability * 100).toFixed(1)}%</td>
                        <td>
                          <span className={`risk-badge ${a.risk_result.risk_category}`}>
                            {a.risk_result.risk_category}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'diet' && (
          <>
            <div className="panel-card">
              <div className="form-row">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="diet-pref" className="form-label">
                    Dietary Preference
                  </label>
                  <select
                    id="diet-pref"
                    className="form-select"
                    value={dietPref}
                    onChange={(e) => setDietPref(e.target.value)}
                  >
                    <option value="vegetarian">Indian Vegetarian</option>
                    <option value="non_vegetarian">Indian Non-Vegetarian</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="diet-allergies" className="form-label">
                    Allergies to Flag (comma-separated)
                  </label>
                  <input
                    id="diet-allergies"
                    type="text"
                    className="form-input"
                    placeholder="e.g., peanuts, dairy, gluten, fish"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {dietData && (
              <>
                <div className="alert-box alert-info">
                  <Info size={17} />
                  <span>{dietData.safety_note}</span>
                </div>

                {(['breakfast', 'lunch', 'dinner'] as const).map((mealType) => (
                  <div key={mealType} className="panel-card">
                    <div className="panel-card-header">
                      <h3 style={{ textTransform: 'capitalize' }}>
                        {mealType} Suggestions
                      </h3>
                    </div>
                    <div className="meal-grid">
                      {dietData.meals[mealType].map((meal) => (
                        <div key={meal.name} className="meal-card">
                          <h4>{meal.name}</h4>
                          <p>{meal.notes}</p>
                          {meal.allergy_warning && (
                            <div
                              className="alert-box alert-danger"
                              style={{ marginTop: 10, marginBottom: 0, padding: '7px 10px', fontSize: '0.78rem' }}
                            >
                              <AlertTriangle size={14} />
                              <span>{meal.allergy_warning}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="panel-card">
                  <div className="panel-card-header">
                    <h3>Activity, Sleep &amp; Hydration</h3>
                  </div>
                  <div className="meal-grid">
                    <div className="meal-card">
                      <h4>Physical Activity</h4>
                      <ul style={{ margin: '6px 0 0 16px', padding: 0, fontSize: '0.84rem', color: '#486581' }}>
                        {dietData.physical_activity.map((tip) => (
                          <li key={tip} style={{ marginBottom: 6 }}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="meal-card">
                      <h4>Sleep &amp; Hydration</h4>
                      <ul style={{ margin: '6px 0 0 16px', padding: 0, fontSize: '0.84rem', color: '#486581' }}>
                        {dietData.sleep_and_hydration.map((tip) => (
                          <li key={tip} style={{ marginBottom: 6 }}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="meal-card">
                      <h4>Healthy Daily Habits</h4>
                      <ul style={{ margin: '6px 0 0 16px', padding: 0, fontSize: '0.84rem', color: '#486581' }}>
                        {dietData.healthy_habits.map((tip) => (
                          <li key={tip} style={{ marginBottom: 6 }}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {tab === 'appointments' && (
          <>
            <div className="panel-card">
              <div className="panel-card-header">
                <h2>Your Appointment Requests</h2>
              </div>
              {appointments.length === 0 ? (
                <p style={{ color: '#627d98', fontSize: '0.9rem' }}>
                  No appointment requests yet. Choose a demo record below to test the workflow.
                </p>
              ) : (
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Doctor</th>
                        <th>Date &amp; Time</th>
                        <th>Status</th>
                        <th>Admin Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments.map((a) => (
                        <tr key={a.id}>
                          <td>
                            <strong>{a.doctor_name}</strong>
                            <div style={{ fontSize: '0.8rem', color: '#627d98' }}>
                              {a.doctor_specialty} · {a.doctor_location}
                            </div>
                          </td>
                          <td>
                            {a.preferred_date} · {a.preferred_time}
                          </td>
                          <td>
                            <span
                              className={`risk-badge ${
                                a.status === 'confirmed' || a.status === 'completed'
                                  ? 'low'
                                  : a.status === 'cancelled'
                                  ? 'high'
                                  : 'medium'
                              }`}
                            >
                              {a.status}
                            </span>
                          </td>
                          <td>{a.admin_note || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="panel-card">
              <div className="panel-card-header">
                <h3>Request a Demo Doctor Consultation</h3>
                <span className="demo-pill">Demo Records Only</span>
              </div>
              <div className="doctors-grid">
                {doctors.map((d) => (
                  <div key={d.id} className="doctor-card">
                    <div className="doctor-header">
                      <div className="doctor-avatar">{d.initials}</div>
                      <span className="demo-pill">Demo Record</span>
                    </div>
                    <h3>{d.name}</h3>
                    <p className="doctor-specialty">{d.specialty}</p>
                    <p style={{ fontSize: '0.84rem', color: '#627d98', marginBottom: 14 }}>
                      {d.location} · {d.availability_note}
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm btn-block"
                      onClick={() => onSelectDoctor(d)}
                    >
                      Request Slot
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'model' && modelInfo && (
          <div className="panel-card">
            <div className="panel-card-header">
              <h2>{modelInfo.model_name}</h2>
              <span className="phase-tag ready">v{modelInfo.model_version}</span>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#486581', marginBottom: 16 }}>
              Dataset: <strong>{modelInfo.dataset}</strong> · ROC-AUC:{' '}
              <strong>{modelInfo.roc_auc}</strong> · Brier Calibration Score:{' '}
              <strong>{modelInfo.brier_score}</strong>
            </p>
            <div className="alert-box alert-info">
              <span>{modelInfo.thresholds.method}</span>
            </div>
            <div className="form-row">
              <div className="meal-card">
                <h4>
                  Low / Medium Cutoff ({(modelInfo.thresholds.low_medium * 100).toFixed(1)}%)
                </h4>
                <p>
                  Test Recall: <strong>{(modelInfo.test_metrics_low_medium_cutoff.recall * 100).toFixed(1)}%</strong>
                  <br />
                  Precision: {(modelInfo.test_metrics_low_medium_cutoff.precision * 100).toFixed(1)}%
                  <br />
                  F1-Score: {modelInfo.test_metrics_low_medium_cutoff.f1_score}
                  <br />
                  Confusion Matrix: TP {modelInfo.test_metrics_low_medium_cutoff.confusion_matrix.tp}, FN{' '}
                  {modelInfo.test_metrics_low_medium_cutoff.confusion_matrix.fn}, FP{' '}
                  {modelInfo.test_metrics_low_medium_cutoff.confusion_matrix.fp}, TN{' '}
                  {modelInfo.test_metrics_low_medium_cutoff.confusion_matrix.tn}
                </p>
              </div>
              <div className="meal-card">
                <h4>
                  Medium / High Cutoff ({(modelInfo.thresholds.medium_high * 100).toFixed(1)}%)
                </h4>
                <p>
                  Test Recall: <strong>{(modelInfo.test_metrics_medium_high_cutoff.recall * 100).toFixed(1)}%</strong>
                  <br />
                  Precision: {(modelInfo.test_metrics_medium_high_cutoff.precision * 100).toFixed(1)}%
                  <br />
                  F1-Score: {modelInfo.test_metrics_medium_high_cutoff.f1_score}
                  <br />
                  Confusion Matrix: TP {modelInfo.test_metrics_medium_high_cutoff.confusion_matrix.tp}, FN{' '}
                  {modelInfo.test_metrics_medium_high_cutoff.confusion_matrix.fn}, FP{' '}
                  {modelInfo.test_metrics_medium_high_cutoff.confusion_matrix.fp}, TN{' '}
                  {modelInfo.test_metrics_medium_high_cutoff.confusion_matrix.tn}
                </p>
              </div>
            </div>
            <h4 style={{ marginTop: 18, marginBottom: 8 }}>Documented Limitations</h4>
            <ul style={{ margin: '0 0 0 18px', fontSize: '0.86rem', color: '#486581', lineHeight: 1.6 }}>
              {modelInfo.limitations.map((lim) => (
                <li key={lim} style={{ marginBottom: 6 }}>{lim}</li>
              ))}
            </ul>
          </div>
        )}

        {tab === 'profile' && (
          <div className="panel-card" style={{ maxWidth: 680 }}>
            <div className="panel-card-header">
              <h2>Personal Health Profile</h2>
            </div>
            {profileStatus && (
              <div className="alert-box alert-success">
                <CheckCircle2 size={17} />
                <span>{profileStatus}</span>
              </div>
            )}
            {profileError && (
              <div className="alert-box alert-danger">
                <AlertTriangle size={17} />
                <span>{profileError}</span>
              </div>
            )}
            <form onSubmit={saveProfile}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    className="form-input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    className="form-input"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Bengaluru"
                  />
                </div>
              </div>
              <div className="form-row-3">
                <div className="form-group">
                  <label className="form-label">Age</label>
                  <input
                    type="number"
                    className="form-input"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Height (cm)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Weight (kg)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Sex</label>
                  <select className="form-select" value={sex} onChange={(e) => setSex(e.target.value)}>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Diet Preference</label>
                  <select className="form-select" value={dietPref} onChange={(e) => setDietPref(e.target.value)}>
                    <option value="vegetarian">Indian Vegetarian</option>
                    <option value="non_vegetarian">Indian Non-Vegetarian</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Food Allergies</label>
                <input
                  className="form-input"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  placeholder="e.g., peanuts, dairy"
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Save Profile
              </button>
            </form>
          </div>
        )}

        <p style={{ fontSize: '0.78rem', color: '#627d98', marginTop: 20 }}>
          {MEDICAL_DISCLAIMER}
        </p>
      </main>
    </div>
  );
};
