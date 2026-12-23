from __future__ import annotations

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


# --- Auth & Profile ---
class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    age: int | None = None
    sex: str | None = None
    height_cm: float | None = None
    weight_kg: float | None = None
    diet_preference: str = "vegetarian"
    allergies: str = ""
    phone: str | None = None
    city: str | None = None


class UserProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    age: int | None = Field(default=None, ge=18, le=110)
    sex: str | None = Field(default=None, max_length=32)
    height_cm: float | None = Field(default=None, ge=100, le=250)
    weight_kg: float | None = Field(default=None, ge=25, le=300)
    diet_preference: Literal["vegetarian", "non_vegetarian", "eggetarian", "vegan"] = "vegetarian"
    allergies: str = Field(default="", max_length=400)
    phone: str | None = Field(default=None, max_length=30)
    city: str | None = Field(default=None, max_length=100)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    full_name: str
    role: str
    is_active: bool
    created_at: datetime
    profile: UserProfileResponse | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Health Assessment & Risk Prediction ---
class HealthAssessmentInput(BaseModel):
    age: int = Field(..., ge=18, le=110)
    sex: Literal["Female", "Male", "Other"]
    height_cm: float = Field(..., ge=100, le=250)
    weight_kg: float = Field(..., ge=25, le=300)
    systolic_bp: int = Field(..., ge=70, le=260)
    diastolic_bp: int = Field(..., ge=40, le=160)
    fasting_glucose: float = Field(..., ge=40, le=600)
    hba1c: float | None = Field(default=None, ge=3.5, le=20)
    family_history: Literal["No", "One parent/sibling", "Multiple relatives", "Unsure"]
    physical_activity: Literal["Low", "Moderate", "High"]
    symptoms: list[str] = Field(default_factory=list, max_length=20)
    emergency_symptoms: list[str] = Field(default_factory=list, max_length=10)
    existing_conditions: list[str] = Field(default_factory=list, max_length=20)
    # Optional Pima-specific fields if user happens to know them
    pregnancies: int | None = Field(default=None, ge=0, le=20)

    @field_validator("diastolic_bp")
    @classmethod
    def check_bp_order(cls, v: int, info) -> int:
        sys_bp = info.data.get("systolic_bp")
        if sys_bp is not None and v >= sys_bp:
            raise ValueError("Diastolic blood pressure must be lower than systolic blood pressure.")
        return v


class RiskFactorItem(BaseModel):
    feature: str
    label: str
    user_value: str
    impact: Literal["elevating", "protective", "neutral", "context"]
    note: str


class RiskResultResponse(BaseModel):
    assessment_id: int | None = None
    bmi: float
    model_name: str
    model_version: str
    estimated_probability: float
    risk_category: Literal["low", "medium", "high"]
    threshold_low_medium: float
    threshold_medium_high: float
    emergency_flagged: bool
    emergency_message: str | None = None
    factors: list[RiskFactorItem]
    explanation: str
    next_steps: list[str]
    disclaimer: str
    saved: bool = False
    created_at: datetime | None = None


class AssessmentHistoryItem(BaseModel):
    id: int
    age: int
    sex: str
    height_cm: float
    weight_kg: float
    bmi: float
    systolic_bp: int
    diastolic_bp: int
    fasting_glucose: float
    hba1c: float | None
    family_history: str
    physical_activity: str
    symptoms: list[str]
    emergency_symptoms: list[str]
    existing_conditions: list[str]
    created_at: datetime
    risk_result: RiskResultResponse


# --- Chatbot ---
class ChatMessageRequest(BaseModel):
    conversation_id: int | None = None
    message: str = Field(..., min_length=1, max_length=2000)
    language: str = Field(default="en", max_length=16)


class ChatMessageResponse(BaseModel):
    id: int
    conversation_id: int
    sender: Literal["user", "assistant"]
    content: str
    response_mode: str | None = None
    safety_flag: str | None = None
    created_at: datetime


class ChatConversationResponse(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime
    message_count: int = 0


class ChatReplyEnvelope(BaseModel):
    conversation_id: int
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse
    ai_provider_configured: bool


# --- Doctors & Appointments ---
class DoctorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    initials: str
    specialty: str
    location: str
    experience_years: int
    languages: str
    clinic_label: str
    availability_note: str
    is_demo: bool
    is_active: bool


class AppointmentCreateRequest(BaseModel):
    doctor_id: int
    preferred_date: str = Field(..., min_length=8, max_length=20)
    preferred_time: str = Field(..., min_length=3, max_length=30)
    reason: str = Field(default="", max_length=500)


class AppointmentResponse(BaseModel):
    id: int
    user_id: int
    user_name: str | None = None
    user_email: str | None = None
    doctor_id: int
    doctor_name: str
    doctor_specialty: str
    doctor_location: str
    doctor_is_demo: bool
    preferred_date: str
    preferred_time: str
    reason: str
    status: str
    admin_note: str
    created_at: datetime


class AppointmentStatusUpdateRequest(BaseModel):
    status: Literal["pending", "confirmed", "completed", "cancelled"]
    admin_note: str = Field(default="", max_length=400)


# --- Health References ---
class HealthReferenceBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=220)
    organization: str = Field(..., min_length=2, max_length=200)
    short_org: str = Field(..., min_length=2, max_length=40)
    url: str = Field(..., min_length=8, max_length=500)
    last_verified: str = Field(..., min_length=4, max_length=80)
    summary: str = Field(..., min_length=10, max_length=1200)
    category: str = Field(default="Public Health", max_length=80)


class HealthReferenceCreate(HealthReferenceBase):
    pass


class HealthReferenceResponse(HealthReferenceBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime
