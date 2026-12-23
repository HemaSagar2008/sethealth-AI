"""Comprehensive automated test suite for SetHealth AI FastAPI backend.

Runs against an isolated temporary SQLite database so local dev data is untouched.
Execute with:
  cd backend && .venv/bin/python -m unittest tests/test_api.py -v
"""

from __future__ import annotations

import os
import tempfile
import unittest
from pathlib import Path

# Configure isolated temp DB BEFORE importing app modules
_TMP_DIR = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_TMP_DIR.name) / 'test_sethealth.db'}"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-for-automated-suite"
os.environ["AI_API_KEY"] = ""
os.environ["GEMINI_API_KEY"] = ""
os.environ["OPENAI_API_KEY"] = ""

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402


class SetHealthAPITests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._ctx = TestClient(app)
        cls.client = cls._ctx.__enter__()

    @classmethod
    def tearDownClass(cls) -> None:
        cls._ctx.__exit__(None, None, None)
        _TMP_DIR.cleanup()

    def _register_and_login_user(self, email: str, name: str = "Test User") -> dict[str, str]:
        resp = self.client.post(
            "/api/auth/register",
            json={"full_name": name, "email": email, "password": "StrongPassword123!"},
        )
        if resp.status_code == 409:
            resp = self.client.post(
                "/api/auth/login",
                json={"email": email, "password": "StrongPassword123!"},
            )
        self.assertIn(resp.status_code, (200, 201), resp.text)
        token = resp.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    def _login_admin(self) -> dict[str, str]:
        resp = self.client.post(
            "/api/auth/login",
            json={"email": "admin@sethealth.org", "password": "Admin@SetHealth2026"},
        )
        self.assertEqual(resp.status_code, 200, resp.text)
        return {"Authorization": f"Bearer {resp.json()['access_token']}"}

    def test_01_health_check(self) -> None:
        resp = self.client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["status"], "ok")

    def test_02_auth_me_requires_token(self) -> None:
        resp = self.client.get("/api/auth/me")
        self.assertEqual(resp.status_code, 401)

    def test_03_auth_bad_password_rejected(self) -> None:
        self._register_and_login_user("badpw@example.org")
        resp = self.client.post(
            "/api/auth/login",
            json={"email": "badpw@example.org", "password": "WrongPassword!"},
        )
        self.assertEqual(resp.status_code, 401)

    def test_04_rbac_blocks_user_from_admin(self) -> None:
        user_hdr = self._register_and_login_user("rbac_user@example.org")
        resp = self.client.get("/api/admin/stats", headers=user_hdr)
        self.assertEqual(resp.status_code, 403)

        admin_hdr = self._login_admin()
        ok = self.client.get("/api/admin/stats", headers=admin_hdr)
        self.assertEqual(ok.status_code, 200)
        self.assertIn("risk_breakdown", ok.json())

    def test_05_self_registration_never_grants_admin(self) -> None:
        resp = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Attempt Admin",
                "email": "no_admin@example.org",
                "password": "StrongPassword123!",
                "role": "admin",
            },
        )
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(resp.json()["user"]["role"], "user")

    def test_06_assessment_rejects_impossible_bp(self) -> None:
        resp = self.client.post(
            "/api/assessments/predict",
            json={
                "age": 40,
                "sex": "Male",
                "height_cm": 172,
                "weight_kg": 75,
                "systolic_bp": 100,
                "diastolic_bp": 120,
                "fasting_glucose": 98,
                "family_history": "No",
                "physical_activity": "Moderate",
            },
        )
        self.assertEqual(resp.status_code, 422)

    def test_07_assessment_ml_prediction_and_history(self) -> None:
        hdr = self._register_and_login_user("ml_user@example.org")
        resp = self.client.post(
            "/api/assessments/predict",
            headers=hdr,
            json={
                "age": 50,
                "sex": "Female",
                "height_cm": 158,
                "weight_kg": 78,
                "systolic_bp": 142,
                "diastolic_bp": 90,
                "fasting_glucose": 156,
                "hba1c": 6.5,
                "family_history": "Multiple relatives",
                "physical_activity": "Low",
                "symptoms": ["Frequent urination", "Excessive thirst"],
                "emergency_symptoms": [],
                "existing_conditions": ["Hypertension"],
            },
        )
        self.assertEqual(resp.status_code, 200, resp.text)
        data = resp.json()
        self.assertTrue(data["saved"])
        self.assertIn(data["risk_category"], ("low", "medium", "high"))
        self.assertGreaterEqual(data["estimated_probability"], 0.0)
        self.assertLessEqual(data["estimated_probability"], 1.0)
        self.assertGreater(len(data["factors"]), 0)

        hist = self.client.get("/api/assessments", headers=hdr)
        self.assertEqual(hist.status_code, 200)
        self.assertEqual(len(hist.json()), 1)

    def test_08_model_info_exposes_recall_metrics(self) -> None:
        resp = self.client.get("/api/assessments/model-info")
        self.assertEqual(resp.status_code, 200)
        info = resp.json()
        self.assertGreater(info["roc_auc"], 0.7)
        self.assertGreater(info["test_metrics_low_medium_cutoff"]["recall"], 0.8)

    def test_09_chatbot_fallback_emergency_and_language(self) -> None:
        status = self.client.get("/api/chat/status").json()
        self.assertFalse(status["ai_provider_configured"])
        self.assertEqual(status["mode"], "safe_fallback")

        # Emergency guardrail
        em = self.client.post(
            "/api/chat/message",
            json={"message": "I have severe chest pain and difficulty breathing"},
        )
        self.assertEqual(em.status_code, 200)
        self.assertEqual(em.json()["assistant_message"]["safety_flag"], "emergency")
        self.assertIn("112", em.json()["assistant_message"]["content"])

        # Multilingual safe fallback note
        hi = self.client.post(
            "/api/chat/message",
            json={"message": "What does HbA1c measure?", "language": "hi"},
        )
        self.assertEqual(hi.status_code, 200)
        self.assertIn("Hindi", hi.json()["assistant_message"]["content"])

    def test_10_symptom_checker_pdf_64_conditions(self) -> None:
        cat = self.client.get("/api/symptoms/catalog")
        self.assertEqual(cat.status_code, 200)
        self.assertEqual(cat.json()["total_conditions"], 64)
        self.assertEqual(len(cat.json()["emergency_red_flags"]), 8)

        # Red-flag-first halt
        rf = self.client.post(
            "/api/symptoms/compare",
            json={"selected_symptoms": ["Fever"], "red_flag_ids": ["stroke_signs"]},
        )
        self.assertEqual(rf.status_code, 200)
        self.assertEqual(rf.json()["triage_level"], "emergency")
        self.assertEqual(rf.json()["possible_conditions"], [])

        # Dengue ranking check
        dg = self.client.post(
            "/api/symptoms/compare",
            json={
                "selected_symptoms": ["Sudden high fever", "Pain behind the eyes", "Muscle/joint pain"],
                "context_tags": ["mosquito"],
            },
        )
        self.assertEqual(dg.status_code, 200)
        self.assertEqual(dg.json()["possible_conditions"][0]["condition_name"], "Dengue")

    def test_11_diet_recommendations_flag_allergies(self) -> None:
        resp = self.client.get(
            "/api/recommendations",
            params={"diet_preference": "vegetarian", "allergies": "dairy"},
        )
        self.assertEqual(resp.status_code, 200)
        all_meals = [
            m
            for meals in resp.json()["meals"].values()
            for m in meals
        ]
        self.assertTrue(any(m["allergy_warning"] for m in all_meals))

    def test_12_doctors_appointments_and_references_lifecycle(self) -> None:
        docs = self.client.get("/api/doctors").json()
        self.assertEqual(len(docs), 6)
        self.assertTrue(all(d["is_demo"] for d in docs))

        user_hdr = self._register_and_login_user("appt_user@example.org")
        created = self.client.post(
            "/api/appointments",
            headers=user_hdr,
            json={
                "doctor_id": docs[0]["id"],
                "preferred_date": "2026-12-30",
                "preferred_time": "10:00 AM",
                "reason": "Preventive check",
            },
        )
        self.assertEqual(created.status_code, 201)
        appt_id = created.json()["id"]

        admin_hdr = self._login_admin()
        upd = self.client.patch(
            f"/api/admin/appointments/{appt_id}",
            headers=admin_hdr,
            json={"status": "confirmed", "admin_note": "Confirmed demo slot"},
        )
        self.assertEqual(upd.status_code, 200)
        self.assertEqual(upd.json()["status"], "confirmed")

        # Admin reference create & delete
        ref = self.client.post(
            "/api/admin/references",
            headers=admin_hdr,
            json={
                "title": "WHO Diabetes Fact Sheet",
                "organization": "World Health Organization",
                "short_org": "WHO",
                "url": "https://www.who.int/news-room/fact-sheets/detail/diabetes",
                "last_verified": "2026-12-22",
                "summary": "Official WHO fact sheet on diabetes prevention and screening.",
                "category": "Global Public Health",
            },
        )
        self.assertEqual(ref.status_code, 201)
        ref_id = ref.json()["id"]
        deleted = self.client.delete(f"/api/admin/references/{ref_id}", headers=admin_hdr)
        self.assertEqual(deleted.status_code, 204)


if __name__ == "__main__":
    unittest.main()
