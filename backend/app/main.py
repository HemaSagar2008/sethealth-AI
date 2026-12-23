from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS
from app.database import Base, SessionLocal, engine
from app.routers import admin, assessments, auth, chat, doctors, hospitals, recommendations, references, symptoms, weather
from app.seed import seed_initial_data


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="SetHealth AI API",
    description=(
        "Educational healthcare assistance backend providing role-based auth, "
        "recall-focused Type 2 diabetes screening (Logistic Regression on Pima benchmark), "
        "safe AI health assistant chat, verified public health references, Indian lifestyle tips, "
        "and doctor appointment requests."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(assessments.router)
app.include_router(chat.router)
app.include_router(doctors.router)
app.include_router(references.router)
app.include_router(recommendations.router)
app.include_router(symptoms.router)
app.include_router(hospitals.router)
app.include_router(weather.router)
app.include_router(admin.router)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "SetHealth AI API"}
