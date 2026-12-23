-- SetHealth AI — PostgreSQL / Supabase Database Schema
-- Includes all 9 core tables with foreign keys, role constraints, and indexes.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  age INTEGER CHECK (age IS NULL OR (age >= 18 AND age <= 110)),
  sex VARCHAR(32),
  height_cm DOUBLE PRECISION CHECK (height_cm IS NULL OR (height_cm >= 100 AND height_cm <= 250)),
  weight_kg DOUBLE PRECISION CHECK (weight_kg IS NULL OR (weight_kg >= 25 AND weight_kg <= 300)),
  diet_preference VARCHAR(40) DEFAULT 'vegetarian',
  allergies TEXT DEFAULT '',
  phone VARCHAR(30),
  city VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS health_assessments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  age INTEGER NOT NULL CHECK (age >= 18 AND age <= 110),
  sex VARCHAR(32) NOT NULL,
  height_cm DOUBLE PRECISION NOT NULL CHECK (height_cm >= 100 AND height_cm <= 250),
  weight_kg DOUBLE PRECISION NOT NULL CHECK (weight_kg >= 25 AND weight_kg <= 300),
  bmi DOUBLE PRECISION NOT NULL,
  systolic_bp INTEGER NOT NULL CHECK (systolic_bp >= 70 AND systolic_bp <= 260),
  diastolic_bp INTEGER NOT NULL CHECK (diastolic_bp >= 40 AND diastolic_bp <= 160),
  fasting_glucose DOUBLE PRECISION NOT NULL CHECK (fasting_glucose >= 40 AND fasting_glucose <= 600),
  hba1c DOUBLE PRECISION CHECK (hba1c IS NULL OR (hba1c >= 3.5 AND hba1c <= 20)),
  family_history VARCHAR(64) NOT NULL,
  physical_activity VARCHAR(40) NOT NULL,
  symptoms_json TEXT NOT NULL DEFAULT '[]',
  emergency_symptoms_json TEXT NOT NULL DEFAULT '[]',
  existing_conditions_json TEXT NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS risk_results (
  id SERIAL PRIMARY KEY,
  assessment_id INTEGER UNIQUE NOT NULL REFERENCES health_assessments(id) ON DELETE CASCADE,
  model_name VARCHAR(120) NOT NULL,
  model_version VARCHAR(40) NOT NULL,
  estimated_probability DOUBLE PRECISION NOT NULL CHECK (estimated_probability >= 0 AND estimated_probability <= 1),
  risk_category VARCHAR(20) NOT NULL CHECK (risk_category IN ('low', 'medium', 'high')),
  threshold_low_medium DOUBLE PRECISION NOT NULL,
  threshold_medium_high DOUBLE PRECISION NOT NULL,
  emergency_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  factors_json TEXT NOT NULL DEFAULT '[]',
  explanation TEXT NOT NULL,
  next_steps_json TEXT NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chatbot_conversations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL DEFAULT 'New Health Conversation',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chatbot_messages (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES chatbot_conversations(id) ON DELETE CASCADE,
  sender VARCHAR(20) NOT NULL CHECK (sender IN ('user', 'assistant')),
  content TEXT NOT NULL,
  response_mode VARCHAR(40) DEFAULT 'user',
  safety_flag VARCHAR(60),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doctors (
  id SERIAL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  initials VARCHAR(8) NOT NULL,
  specialty VARCHAR(120) NOT NULL,
  location VARCHAR(100) NOT NULL,
  experience_years INTEGER NOT NULL DEFAULT 1,
  languages VARCHAR(200) NOT NULL DEFAULT 'English',
  clinic_label VARCHAR(200) NOT NULL,
  availability_note VARCHAR(200) DEFAULT 'Mon–Fri, 10:00 AM – 6:00 PM',
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  preferred_date VARCHAR(20) NOT NULL,
  preferred_time VARCHAR(30) NOT NULL,
  reason TEXT DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  admin_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS health_references (
  id SERIAL PRIMARY KEY,
  title VARCHAR(220) NOT NULL,
  organization VARCHAR(200) NOT NULL,
  short_org VARCHAR(40) NOT NULL,
  url VARCHAR(500) NOT NULL,
  last_verified VARCHAR(80) NOT NULL,
  summary TEXT NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'Public Health',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assessments_user ON health_assessments(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON chatbot_conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON chatbot_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_appointments_user ON appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
