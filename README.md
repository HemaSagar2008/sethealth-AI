# SetHealth AI — Your Personal AI Health Assistance Platform

Complete, production-ready full-stack healthcare educational web application built across Phases 1–10.

> **Medical Disclaimer:** SetHealth AI provides educational information and estimated health risks. It is not a medical diagnosis and does not replace professional medical advice. Consult a qualified healthcare professional for diagnosis and treatment.

## Key Features
- **Landing Page & Design System**: White (`#FFFFFF`), Light Background (`#F4F8FC`), Primary Blue (`#1677D2`), Dark Blue (`#123B63`), clinical Low/Medium/High status colors, responsive Vanilla CSS, and custom illustrations.
- **Role-Based Authentication & Dashboards**:
  - **User Dashboard**: Overview stats, threshold-accurate risk meter, assessment history, embedded AI Health Assistant with saved chats, **64-Condition Symptom Checker**, **Nearby Hospitals (Live Location)**, **Indian Food & Lifestyle Tips** (with allergy flags), Demo Doctor appointments, ML Model Info, and Profile editor.
  - **Admin Dashboard**: System stats, risk breakdown bars, user active/disable management, appointment status updates, and official WHO/ICMR/MoHFW health reference CRUD (server-enforced `403` for non-admins).
- **Type 2 Diabetes ML Model** (`ml/train_diabetes_model.py`): Calibrated `LogisticRegression` on the public Pima Indians Diabetes dataset (`n = 768`), ROC-AUC `0.812`, Brier score `0.173`, recall-focused cutoffs (`88.9%` test recall at low/medium threshold `21.5%`).
- **64-Condition PDF Disease & Symptom Reference Guide**: Red-flag-first triage (immediately stops scoring and shows `112`/`108` emergency instructions), specificity-weighted overlap ranking across 9 categories, searchable condition browser, and chatbot grounding.
- **AI Health Assistance Chatbot**: Server-side proxy supporting **Gemini** (`GEMINI_API_KEY`) or **OpenAI / ChatGPT** (`OPENAI_API_KEY`), with honest **Safe Fallback Mode**, emergency `112`/`108` guardrails, and PDF grounding.
- **Multilingual UI & Voice**: 6 languages (`English`, `हिन्दी`, `తెలుగు`, `தமிழ்`, `ಕನ್ನಡ`, `മലയാളം`) + Web Speech API voice input (mic) and read-aloud output (speaker) with auto-speak toggle.
- **Live Location & Nearby Hospitals**: Opt-in GPS + city search powered by OpenStreetMap Nominatim + interactive **Leaflet** map + Google Maps directions links (zero API key, no fabricated hospitals, GPS never stored).
- **Live Temperature & Health Advisory**: Real-time **Open-Meteo** temperature, feels-like, humidity, wind, and comfort/hydration/mosquito advisories (no API key).

## Default Dev Credentials
- **Admin:** `admin@sethealth.org` / `Admin@SetHealth2026` (override via env vars `DEFAULT_ADMIN_EMAIL`, `DEFAULT_ADMIN_PASSWORD`)
- **Self-Registration:** Always creates a `user` account (never `admin`).

## Run Locally

### 1. Backend (FastAPI + SQLite default)
```bash
cd /home/antigravity/sethealth-ai/backend
.venv/bin/uvicorn app.main:app --reload --port 8000
```
API docs: `http://127.0.0.1:8000/docs`

### 2. Frontend (React + Vite + TypeScript)
```bash
cd /home/antigravity/sethealth-ai/frontend
npm install
npm run dev
```

### 3. Run Automated Tests
```bash
cd /home/antigravity/sethealth-ai/backend
.venv/bin/python -m unittest tests/test_api.py -v
```

### 4. Retrain ML Model
```bash
cd /home/antigravity/sethealth-ai
backend/.venv/bin/python ml/train_diabetes_model.py
```

## Production Deployment with Docker Compose (PostgreSQL 16 + FastAPI + Nginx)
```bash
cd /home/antigravity/sethealth-ai
cp .env.example .env
# Edit .env with strong JWT_SECRET_KEY, POSTGRES_PASSWORD, and optional GEMINI_API_KEY / OPENAI_API_KEY
docker compose up --build -d
```
- Frontend (Nginx + `/api` reverse proxy): port `8080`
- Backend FastAPI: port `8000`
- PostgreSQL 16 (initialized automatically with `backend/schema.sql`)

## Environment Variables (`.env`)
- `DATABASE_URL` — PostgreSQL/Supabase URL (defaults to local SQLite if unset)
- `JWT_SECRET_KEY` — Strong random secret for production
- `CORS_ORIGINS` — Comma-separated allowed origins
- `GEMINI_API_KEY` or `OPENAI_API_KEY` (or `AI_API_KEY` + `AI_PROVIDER`) — Server-side only; never exposed in frontend code
- `AI_MODEL` — Optional model override (`gemini-2.5-flash` / `gpt-4o-mini`)
- `DEFAULT_ADMIN_EMAIL` / `DEFAULT_ADMIN_PASSWORD` — Initial admin seed credentials
