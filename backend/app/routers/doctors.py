from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Appointment, Doctor, User
from app.schemas import AppointmentCreateRequest, AppointmentResponse, DoctorResponse
from app.security import get_current_user

router = APIRouter(prefix="/api", tags=["Doctors & Appointments"])


@router.get("/doctors", response_model=list[DoctorResponse])
def list_doctors(
    q: str | None = Query(default=None),
    specialty: str | None = Query(default=None),
    location: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[DoctorResponse]:
    query = db.query(Doctor).filter(Doctor.is_active == True)
    if specialty and specialty != "All":
        query = query.filter(Doctor.specialty == specialty)
    if location and location != "All":
        query = query.filter(Doctor.location == location)
    doctors = query.order_by(Doctor.name.asc()).all()
    if q and q.strip():
        needle = q.strip().lower()
        doctors = [
            d for d in doctors
            if needle in d.name.lower()
            or needle in d.specialty.lower()
            or needle in d.location.lower()
        ]
    return [DoctorResponse.model_validate(d) for d in doctors]


@router.post("/appointments", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def create_appointment(
    payload: AppointmentCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AppointmentResponse:
    doctor = db.query(Doctor).filter(Doctor.id == payload.doctor_id, Doctor.is_active == True).first()
    if not doctor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found.")

    appt = Appointment(
        user_id=current_user.id,
        doctor_id=doctor.id,
        preferred_date=payload.preferred_date.strip(),
        preferred_time=payload.preferred_time.strip(),
        reason=payload.reason.strip(),
        status="pending",
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)

    return AppointmentResponse(
        id=appt.id,
        user_id=appt.user_id,
        user_name=current_user.full_name,
        user_email=current_user.email,
        doctor_id=doctor.id,
        doctor_name=doctor.name,
        doctor_specialty=doctor.specialty,
        doctor_location=doctor.location,
        doctor_is_demo=doctor.is_demo,
        preferred_date=appt.preferred_date,
        preferred_time=appt.preferred_time,
        reason=appt.reason,
        status=appt.status,
        admin_note=appt.admin_note,
        created_at=appt.created_at,
    )


@router.get("/appointments", response_model=list[AppointmentResponse])
def list_my_appointments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AppointmentResponse]:
    rows = (
        db.query(Appointment)
        .filter(Appointment.user_id == current_user.id)
        .order_by(Appointment.created_at.desc())
        .all()
    )
    return [
        AppointmentResponse(
            id=a.id,
            user_id=a.user_id,
            user_name=current_user.full_name,
            user_email=current_user.email,
            doctor_id=a.doctor_id,
            doctor_name=a.doctor.name,
            doctor_specialty=a.doctor.specialty,
            doctor_location=a.doctor.location,
            doctor_is_demo=a.doctor.is_demo,
            preferred_date=a.preferred_date,
            preferred_time=a.preferred_time,
            reason=a.reason,
            status=a.status,
            admin_note=a.admin_note,
            created_at=a.created_at,
        )
        for a in rows
    ]
