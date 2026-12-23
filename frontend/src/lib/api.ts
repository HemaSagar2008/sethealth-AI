const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'sethealth_auth_token';

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      (data && (data.detail || data.message)) ||
      `Request failed (${response.status})`;
    const msg =
      typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
        ? detail.map((d: { msg?: string }) => d.msg || 'Validation error').join('; ')
        : 'Request failed.';
    throw new Error(msg);
  }

  return data as T;
}

// --- Shared Types ---
export interface UserProfile {
  age: number | null;
  sex: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  diet_preference: 'vegetarian' | 'non_vegetarian' | 'eggetarian' | 'vegan';
  allergies: string;
  phone: string | null;
  city: string | null;
}

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  role: 'user' | 'admin';
  is_active: boolean;
  created_at: string;
  profile: UserProfile | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export interface RiskFactor {
  feature: string;
  label: string;
  user_value: string;
  impact: 'elevating' | 'protective' | 'neutral' | 'context';
  note: string;
}

export interface RiskResult {
  assessment_id: number | null;
  bmi: number;
  model_name: string;
  model_version: string;
  estimated_probability: number;
  risk_category: 'low' | 'medium' | 'high';
  threshold_low_medium: number;
  threshold_medium_high: number;
  emergency_flagged: boolean;
  emergency_message: string | null;
  factors: RiskFactor[];
  explanation: string;
  next_steps: string[];
  disclaimer: string;
  saved: boolean;
  created_at: string | null;
}

export interface AssessmentHistoryItem {
  id: number;
  age: number;
  sex: string;
  height_cm: number;
  weight_kg: number;
  bmi: number;
  systolic_bp: number;
  diastolic_bp: number;
  fasting_glucose: number;
  hba1c: number | null;
  family_history: string;
  physical_activity: string;
  symptoms: string[];
  emergency_symptoms: string[];
  existing_conditions: string[];
  created_at: string;
  risk_result: RiskResult;
}

export interface ChatMessage {
  id: number;
  conversation_id: number;
  sender: 'user' | 'assistant';
  content: string;
  response_mode: string | null;
  safety_flag: string | null;
  created_at: string;
}

export interface ChatConversation {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
}

export interface ChatReplyEnvelope {
  conversation_id: number;
  user_message: ChatMessage;
  assistant_message: ChatMessage;
  ai_provider_configured: boolean;
}

export interface ApiDoctor {
  id: number;
  name: string;
  initials: string;
  specialty: string;
  location: string;
  experience_years: number;
  languages: string;
  clinic_label: string;
  availability_note: string;
  is_demo: boolean;
  is_active: boolean;
}

export interface ApiAppointment {
  id: number;
  user_id: number;
  user_name: string | null;
  user_email: string | null;
  doctor_id: number;
  doctor_name: string;
  doctor_specialty: string;
  doctor_location: string;
  doctor_is_demo: boolean;
  preferred_date: string;
  preferred_time: string;
  reason: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  admin_note: string;
  created_at: string;
}

export interface ApiReference {
  id: number;
  title: string;
  organization: string;
  short_org: string;
  url: string;
  last_verified: string;
  summary: string;
  category: string;
  is_active: boolean;
}

export interface MealItem {
  name: string;
  notes: string;
  tags: string[];
  allergens: string[];
  allergy_warning: string | null;
}

export interface RecommendationsResponse {
  diet_preference: string;
  allergies_checked: string[];
  meals: {
    breakfast: MealItem[];
    lunch: MealItem[];
    dinner: MealItem[];
  };
  physical_activity: string[];
  sleep_and_hydration: string[];
  healthy_habits: string[];
  safety_note: string;
}

export interface AdminStats {
  total_users: number;
  total_assessments: number;
  total_conversations: number;
  total_doctors: number;
  total_appointments: number;
  pending_appointments: number;
  total_references: number;
  risk_breakdown: {
    low: number;
    medium: number;
    high: number;
  };
}

export interface ModelInfo {
  model_name: string;
  model_version: string;
  dataset: string;
  samples_total: number;
  roc_auc: number;
  brier_score: number;
  thresholds: {
    low_medium: number;
    medium_high: number;
    method: string;
  };
  test_metrics_low_medium_cutoff: {
    threshold: number;
    precision: number;
    recall: number;
    f1_score: number;
    confusion_matrix: { tn: number; fp: number; fn: number; tp: number };
  };
  test_metrics_medium_high_cutoff: {
    threshold: number;
    precision: number;
    recall: number;
    f1_score: number;
    confusion_matrix: { tn: number; fp: number; fn: number; tp: number };
  };
  limitations: string[];
}

// --- Symptom Reference & Comparison (64-Condition PDF Guide) ---
export interface SymptomRedFlag {
  id: string;
  label: string;
}

export interface SymptomContextOption {
  id: string;
  label: string;
}

export interface SymptomCatalog {
  metadata: {
    title: string;
    edition: string;
    prepared_on: string;
    version: string;
    condition_count: number;
    intended_use: string;
    safety_note: string;
    emergency_number_india: string;
    reference_sources: { title: string; url: string }[];
  };
  emergency_red_flags: SymptomRedFlag[];
  categories: string[];
  suggested_symptoms: string[];
  context_options: SymptomContextOption[];
  total_conditions: number;
}

export interface ReferenceCondition {
  condition_id: string;
  condition_name: string;
  category: string;
  symptoms: string[];
  symptoms_text: string;
  typical_onset_duration: string;
  risk_factors: string;
  red_flags: string;
  complications: string;
  care_guidance: string;
  source: string;
  reviewed_on: string;
  version: string;
}

export interface SymptomMatchResult {
  condition_id: string;
  condition_name: string;
  category: string;
  overlap_level: 'strong' | 'moderate' | 'low';
  overlap_label: string;
  matched_symptoms: string[];
  other_typical_symptoms: string[];
  typical_onset_duration: string;
  risk_factors: string;
  red_flags: string;
  complications: string;
  care_guidance: string;
  source: string;
  reviewed_on: string;
  version: string;
}

export interface SymptomCompareResponse {
  triage_level: 'emergency' | 'insufficient_input' | 'urgent_review' | 'routine_clinical_review';
  routine_scoring_stopped: boolean;
  emergency_warning: string | null;
  triggered_red_flags: string[];
  possible_conditions: SymptomMatchResult[];
  uncertainty_note: string;
  special_population_note: string | null;
  disclaimer: string;
  source_metadata: SymptomCatalog['metadata'];
}

// --- Nearby Hospitals & Live Location ---
export interface GeocodeResult {
  lat: number;
  lon: number;
  display_name: string;
}

export interface NearbyHospital {
  id: string;
  name: string;
  facility_type: string;
  address: string;
  lat: number;
  lon: number;
  distance_km: number;
  phone: string | null;
  website: string | null;
  opening_hours: string | null;
  emergency_services: boolean | null;
  directions_url: string;
  osm_url: string;
}

export interface NearbyHospitalsResponse {
  center: { lat: number; lon: number };
  radius_km: number;
  facility_type: string;
  source: string;
  upstream_available: boolean;
  notice: string;
  google_maps_search_url: string;
  osm_map_url: string;
  hospitals: NearbyHospital[];
}

// --- Live Temperature & Weather ---
export interface LiveWeatherResponse {
  lat: number;
  lon: number;
  temperature_c: number;
  temperature_f: number;
  feels_like_c: number;
  humidity_pct: number;
  wind_kmh: number;
  weather_code: number;
  condition: string;
  observed_at: string | null;
  timezone: string | null;
  advisory_level: 'low' | 'medium' | 'high';
  health_advisory: string;
  source: string;
}
