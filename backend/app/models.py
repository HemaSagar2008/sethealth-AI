from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(150), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="user")  # 'user' | 'admin'
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    profile = relationship("UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    assessments = relationship("HealthAssessment", back_populates="user", cascade="all, delete-orphan")
    conversations = relationship("ChatbotConversation", back_populates="user", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="user", cascade="all, delete-orphan")


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    age = Column(Integer, nullable=True)
    sex = Column(String(32), nullable=True)
    height_cm = Column(Float, nullable=True)
    weight_kg = Column(Float, nullable=True)
    diet_preference = Column(String(40), nullable=False, default="vegetarian")
    allergies = Column(Text, nullable=False, default="")
    phone = Column(String(30), nullable=True)
    city = Column(String(100), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="profile")


class HealthAssessment(Base):
    __tablename__ = "health_assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    age = Column(Integer, nullable=False)
    sex = Column(String(32), nullable=False)
    height_cm = Column(Float, nullable=False)
    weight_kg = Column(Float, nullable=False)
    bmi = Column(Float, nullable=False)
    systolic_bp = Column(Integer, nullable=False)
    diastolic_bp = Column(Integer, nullable=False)
    fasting_glucose = Column(Float, nullable=False)
    hba1c = Column(Float, nullable=True)
    family_history = Column(String(64), nullable=False)
    physical_activity = Column(String(40), nullable=False)
    symptoms_json = Column(Text, nullable=False, default="[]")
    emergency_symptoms_json = Column(Text, nullable=False, default="[]")
    existing_conditions_json = Column(Text, nullable=False, default="[]")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="assessments")
    risk_result = relationship("RiskResult", back_populates="assessment", uselist=False, cascade="all, delete-orphan")


class RiskResult(Base):
    __tablename__ = "risk_results"

    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(Integer, ForeignKey("health_assessments.id", ondelete="CASCADE"), unique=True, nullable=False)
    model_name = Column(String(120), nullable=False)
    model_version = Column(String(40), nullable=False)
    estimated_probability = Column(Float, nullable=False)
    risk_category = Column(String(20), nullable=False)  # 'low' | 'medium' | 'high'
    threshold_low_medium = Column(Float, nullable=False)
    threshold_medium_high = Column(Float, nullable=False)
    emergency_flagged = Column(Boolean, nullable=False, default=False)
    factors_json = Column(Text, nullable=False, default="[]")
    explanation = Column(Text, nullable=False)
    next_steps_json = Column(Text, nullable=False, default="[]")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    assessment = relationship("HealthAssessment", back_populates="risk_result")


class ChatbotConversation(Base):
    __tablename__ = "chatbot_conversations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    title = Column(String(200), nullable=False, default="New Health Conversation")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="conversations")
    messages = relationship(
        "ChatbotMessage",
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="ChatbotMessage.id",
    )


class ChatbotMessage(Base):
    __tablename__ = "chatbot_messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("chatbot_conversations.id", ondelete="CASCADE"), index=True, nullable=False)
    sender = Column(String(20), nullable=False)  # 'user' | 'assistant'
    content = Column(Text, nullable=False)
    response_mode = Column(String(40), nullable=True, default="user")
    safety_flag = Column(String(60), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    conversation = relationship("ChatbotConversation", back_populates="messages")


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(160), nullable=False)
    initials = Column(String(8), nullable=False)
    specialty = Column(String(120), nullable=False)
    location = Column(String(100), nullable=False)
    experience_years = Column(Integer, nullable=False, default=1)
    languages = Column(String(200), nullable=False, default="English")
    clinic_label = Column(String(200), nullable=False)
    availability_note = Column(String(200), nullable=False, default="Mon–Fri, 10:00 AM – 6:00 PM")
    is_demo = Column(Boolean, nullable=False, default=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    appointments = relationship("Appointment", back_populates="doctor", cascade="all, delete-orphan")


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False)
    preferred_date = Column(String(20), nullable=False)
    preferred_time = Column(String(30), nullable=False)
    reason = Column(Text, nullable=False, default="")
    status = Column(String(20), nullable=False, default="pending")  # pending | confirmed | completed | cancelled
    admin_note = Column(Text, nullable=False, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="appointments")
    doctor = relationship("Doctor", back_populates="appointments")


class HealthReference(Base):
    __tablename__ = "health_references"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(220), nullable=False)
    organization = Column(String(200), nullable=False)
    short_org = Column(String(40), nullable=False)
    url = Column(String(500), nullable=False)
    last_verified = Column(String(80), nullable=False)
    summary = Column(Text, nullable=False)
    category = Column(String(80), nullable=False, default="Public Health")
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
