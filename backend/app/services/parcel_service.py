from secrets import randbelow

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session
from app.models.parcel import Parcel, ParcelStatus
from app.schemas.api_response import Page
from app.schemas.parcel import (
    ParcelCreateRequest, ParcelDetailResponse, ParcelFilter, ParcelResponse,
)


def get_parcels(db: Session, filters: ParcelFilter) -> Page[ParcelResponse]:
    conditions = []
    if filters.id is not None:
        conditions.append(Parcel.id == filters.id)
    if filters.tracking_number is not None:
        conditions.append(Parcel.tracking_number == filters.tracking_number)
    if filters.sender_name is not None:
        conditions.append(Parcel.sender_name.icontains(filters.sender_name, autoescape=True))
    if filters.receiver_name is not None:
        conditions.append(Parcel.receiver_name.icontains(filters.receiver_name, autoescape=True))
    if filters.destination is not None:
        conditions.append(Parcel.destination.icontains(filters.destination, autoescape=True))
    if filters.status:
        conditions.append(Parcel.status.in_(filters.status))
    if filters.from_created_at is not None:
        conditions.append(Parcel.created_at >= filters.from_created_at)
    if filters.to_created_at is not None:
        conditions.append(Parcel.created_at <= filters.to_created_at)

    total = db.scalar(select(func.count()).select_from(Parcel).where(*conditions)) or 0
    statement = (select(Parcel).where(*conditions).order_by(Parcel.id.desc())
                 .offset((filters.page - 1) * filters.size).limit(filters.size))
    parcels = db.scalars(statement).all()
    return Page[ParcelResponse](
        items=[ParcelResponse.model_validate(parcel) for parcel in parcels],
        total=total,
        page=filters.page,
        size=filters.size,
        total_pages=(total + filters.size - 1) // filters.size,
    )


def create_parcel(db: Session, data: ParcelCreateRequest) -> ParcelDetailResponse:
    try:
        parcel = Parcel(**data.model_dump(), tracking_number="TEMP")
        db.add(parcel)
        db.flush()
        parcel.tracking_number = f"PKG{parcel.id:06d}"
        db.commit()
        db.refresh(parcel)
        
        return ParcelDetailResponse.model_validate(parcel)
    except SQLAlchemyError:
        db.rollback()
        raise


def patch_parcel(db: Session, parcel_id: int, status: ParcelStatus) -> ParcelDetailResponse | None:
    try:
        parcel = db.get(Parcel, parcel_id)
        if parcel is None:
            return None
        parcel.status = status
        db.flush()
        db.refresh(parcel)
        response = ParcelDetailResponse.model_validate(parcel)
        db.commit()
        return response
    except SQLAlchemyError:
        db.rollback()
        raise
