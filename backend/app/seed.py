from __future__ import annotations

from sqlalchemy.orm import Session

from app.config import ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD
from app.models import Doctor, HealthReference, User, UserProfile
from app.security import hash_password


INITIAL_REFERENCES = [
    {
        "title": "Global Health Guidance & Noncommunicable Diseases",
        "organization": "World Health Organization (WHO)",
        "short_org": "WHO",
        "url": "https://www.who.int/",
        "last_verified": "2026-12-22",
        "category": "Global Public Health",
        "summary": (
            "Primary international portal for evidence-based public health guidance, "
            "diabetes prevention awareness, physical activity, and nutrition resources."
        ),
    },
    {
        "title": "Indian Biomedical Research & Dietary Guidance",
        "organization": "Indian Council of Medical Research (ICMR)",
        "short_org": "ICMR",
        "url": "https://www.icmr.gov.in/",
        "last_verified": "2026-12-22",
        "category": "Indian Research",
        "summary": (
            "India's apex biomedical research body publishing national health research "
            "and Indian-context dietary and metabolic health resources."
        ),
    },
    {
        "title": "National Public Health Programmes & Alerts",
        "organization": "Ministry of Health and Family Welfare (MoHFW)",
        "short_org": "MoHFW",
        "url": "https://www.mohfw.gov.in/",
        "last_verified": "2026-12-22",
        "category": "Government of India",
        "summary": (
            "Official Government of India ministry portal covering national health "
            "initiatives, preventive screening programmes, and public healthcare notices."
        ),
    },
]

DEMO_DOCTORS = [
    {
        "name": "Dr. Ananya Nair (Demo)",
        "initials": "AN",
        "specialty": "Diabetology & Endocrinology",
        "location": "Bengaluru",
        "experience_years": 11,
        "languages": "English, Hindi, Malayalam",
        "clinic_label": "Sample Outpatient Clinic",
        "availability_note": "Mon–Fri, 10:00 AM – 5:00 PM",
        "is_demo": True,
    },
    {
        "name": "Dr. Rajesh Kulkarni (Demo)",
        "initials": "RK",
        "specialty": "Internal Medicine",
        "location": "Pune",
        "experience_years": 14,
        "languages": "English, Hindi, Marathi",
        "clinic_label": "Sample Health Centre",
        "availability_note": "Mon–Sat, 9:30 AM – 4:30 PM",
        "is_demo": True,
    },
    {
        "name": "Dr. Meera Subramanian (Demo)",
        "initials": "MS",
        "specialty": "Preventive Cardiology",
        "location": "Chennai",
        "experience_years": 9,
        "languages": "English, Tamil",
        "clinic_label": "Sample Heart Care Unit",
        "availability_note": "Tue–Sat, 10:30 AM – 6:00 PM",
        "is_demo": True,
    },
    {
        "name": "Dr. Vikramjit Singh (Demo)",
        "initials": "VS",
        "specialty": "General Physician",
        "location": "New Delhi",
        "experience_years": 12,
        "languages": "English, Hindi, Punjabi",
        "clinic_label": "Sample Family Clinic",
        "availability_note": "Mon–Sat, 9:00 AM – 5:30 PM",
        "is_demo": True,
    },
    {
        "name": "Dr. Farhan Siddiqui (Demo)",
        "initials": "FS",
        "specialty": "Diabetology & Endocrinology",
        "location": "Hyderabad",
        "experience_years": 8,
        "languages": "English, Hindi, Urdu, Telugu",
        "clinic_label": "Sample Metabolic Clinic",
        "availability_note": "Mon–Fri, 11:00 AM – 6:00 PM",
        "is_demo": True,
    },
    {
        "name": "Dr. Kavita Deshmukh (Demo)",
        "initials": "KD",
        "specialty": "Nutrition & Lifestyle Medicine",
        "location": "Mumbai",
        "experience_years": 10,
        "languages": "English, Hindi, Marathi",
        "clinic_label": "Sample Wellness Practice",
        "availability_note": "Mon–Fri, 10:00 AM – 4:00 PM",
        "is_demo": True,
    },
]


def seed_initial_data(db: Session) -> None:
    # Seed default admin account if missing
    admin = db.query(User).filter(User.email == ADMIN_EMAIL.lower()).first()
    if not admin:
        admin = User(
            email=ADMIN_EMAIL.lower(),
            full_name=ADMIN_NAME,
            password_hash=hash_password(ADMIN_PASSWORD),
            role="admin",
            is_active=True,
        )
        db.add(admin)
        db.flush()
        db.add(UserProfile(user_id=admin.id, diet_preference="vegetarian", allergies=""))

    # Seed official WHO, ICMR, MoHFW portals if empty
    if db.query(HealthReference).count() == 0:
        for ref in INITIAL_REFERENCES:
            db.add(HealthReference(**ref))

    # Seed clearly labelled demo doctor records if empty
    if db.query(Doctor).count() == 0:
        for doc in DEMO_DOCTORS:
            db.add(Doctor(**doc))

    db.commit()
