from sqlalchemy import func, select
from uuid import uuid4
from pydantic import ValidationError
from sqlalchemy.exc import SQLAlchemyError
from app.models.parcel import Parcel, ParcelStatus
from app.schemas.api_response import Page
from app.schemas.parcel import ParcelCreateRequest, ParcelDetailResponse, ParcelFilter, ParcelResponse
from app.services.errors import InvalidParcelStatusTransitionError, ParcelNotFoundError
from sqlalchemy.ext.asyncio import AsyncSession
import redis.asyncio as redis
from redis.exceptions import RedisError
from app.utils import parse_parcels_detail_key, ALLOWED_STATUSES

PARCEL_SORT_COLUMNS = {
    "tracking_number": Parcel.tracking_number,
    "sender_name": Parcel.sender_name,
    "receiver_name": Parcel.receiver_name,
    "destination": Parcel.destination,
    "status": Parcel.status,
    "created_at": Parcel.created_at,
}

async def get_parcels(db: AsyncSession, filters: ParcelFilter) -> Page[ParcelResponse]:
    conditions = []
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

    total = (
        await db.scalar(
            select(func.count())
            .select_from(Parcel)
            .where(*conditions)
        )
        or 0
    )
    
    sort_column = PARCEL_SORT_COLUMNS[filters.sort_by]
    sort_expression = sort_column.asc() if filters.sort_order == "asc" else sort_column.desc()
    statement = (
        select(Parcel)
        .where(*conditions)
        .order_by(sort_expression, Parcel.id.desc())
        .offset((filters.page - 1) * filters.size)
        .limit(filters.size)
    )
    
    res = await db.scalars(statement)
    parcels = res.all()
    
    return Page[ParcelResponse](
        items=[ParcelResponse.model_validate(parcel) for parcel in parcels],
        total=total,
        page=filters.page,
        size=filters.size,
        total_pages=(total + filters.size - 1) // filters.size,
    )


async def create_parcel(db: AsyncSession, data: ParcelCreateRequest) -> ParcelDetailResponse:
    try:
        parcel = Parcel(
            tracking_number=uuid4().hex[:20],
            sender_name=data.sender_name,
            receiver_name=data.receiver_name,
            destination=data.destination,
            status=ParcelStatus.PENDING,
        )
        
        db.add(parcel)
        await db.flush()
        parcel.tracking_number = f"PKG{parcel.id:06d}"
        await db.commit()
        await db.refresh(parcel)
        
        return ParcelDetailResponse.model_validate(parcel)
    except SQLAlchemyError:
        await db.rollback()
        raise


async def get_parcel_detail(db: AsyncSession, rc: redis.Redis, parcel_id: int) -> ParcelDetailResponse:
    cache_key = parse_parcels_detail_key(parcel_id)
    try:
        cached = await rc.get(cache_key)
        if cached is not None:
            return ParcelDetailResponse.model_validate_json(cached)
    except (RedisError, ValidationError):
        pass
    
    parcel = await db.scalar(select(Parcel).where(Parcel.id == parcel_id))
    if parcel is None:
        raise ParcelNotFoundError()
    
    response = ParcelDetailResponse.model_validate(parcel)
    try:
        await rc.set(cache_key, ParcelDetailResponse.model_dump_json(response), ex=120)
    except RedisError:
        pass
    
    return response


async def patch_parcel(db: AsyncSession, rc: redis.Redis, parcel_id: int, status: ParcelStatus) -> ParcelDetailResponse:
    try:
        parcel = await db.scalar(
            select(Parcel).where(Parcel.id == parcel_id).with_for_update()
        )
        if parcel is None:
            raise ParcelNotFoundError()

        allowed = ALLOWED_STATUSES.get(parcel.status, set())
        if status not in allowed:
            raise InvalidParcelStatusTransitionError(parcel.status.value, status.value)

        parcel.status = status
        await db.flush()
        await db.refresh(parcel)

        response = ParcelDetailResponse.model_validate(parcel)
        cache_key = parse_parcels_detail_key(parcel.id)
        await db.commit()
    except SQLAlchemyError:
        await db.rollback()
        raise

    try:
        await rc.delete(cache_key)
    except RedisError:
        pass

    return response
