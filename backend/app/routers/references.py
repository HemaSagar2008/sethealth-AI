from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import HealthReference
from app.schemas import HealthReferenceResponse

router = APIRouter(prefix="/api/references", tags=["Official Health References"])


@router.get("", response_model=list[HealthReferenceResponse])
def list_references(db: Session = Depends(get_db)) -> list[HealthReferenceResponse]:
    rows = (
        db.query(HealthReference)
        .filter(HealthReference.is_active == True)
        .order_by(HealthReference.id.asc())
        .all()
    )
    return [HealthReferenceResponse.model_validate(r) for r in rows]
