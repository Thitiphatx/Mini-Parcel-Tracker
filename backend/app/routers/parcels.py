import logging
from typing import Annotated
from fastapi import APIRouter, Depends, Query, Response, status
import redis.asyncio as redis
from sqlalchemy.exc import SQLAlchemyError
from app.database import get_db
from app.schemas.api_response import ApiResponse, ErrorResponse, Page
from app.schemas.parcel import (
    ParcelCreateRequest, ParcelDetailResponse, ParcelFilter, ParcelResponse, ParcelStatusUpdateRequest,
)
from app.services import parcel_service
from app.services.errors import InvalidParcelStatusTransitionError, ParcelNotFoundError
from sqlalchemy.ext.asyncio import AsyncSession
from app.redis import get_redis

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/parcels", tags=["Parcels"])



def parcel_error(response: Response, status_code: int, code: str, message: str) -> ApiResponse:
    response.status_code = status_code
    return ApiResponse(success=False, error=ErrorResponse(code=code, message=message))


def database_error(response: Response, message: str) -> ApiResponse:
    logger.exception(message)
    return parcel_error(response, status.HTTP_500_INTERNAL_SERVER_ERROR, "DATABASE_ERROR", message)


@router.get(
    "",
    response_model=ApiResponse[Page[ParcelResponse]],
    responses={
        500: {"model": ApiResponse[Page[ParcelResponse]]}
    }
)
async def get_parcels(
    filters: Annotated[ParcelFilter, Query()],
    db: Annotated[AsyncSession, Depends(get_db)],
    response: Response
):
    try:
        data = await parcel_service.get_parcels(db, filters)
        return ApiResponse(success=True, data=data)
    except SQLAlchemyError:
        return database_error(response, "Unable to retrieve parcels")


@router.get(
    "/{parcel_id}",
    response_model=ApiResponse[ParcelDetailResponse],
    responses={
        404: {"model": ApiResponse[ParcelDetailResponse]},
        500: {"model": ApiResponse[ParcelDetailResponse]}
    }
)
async def get_parcel_detail(
    parcel_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    rc: Annotated[redis.Redis, Depends(get_redis)],
    response: Response
):
    try:
        data = await parcel_service.get_parcel_detail(db, rc, parcel_id)
        return ApiResponse(success=True, data=data)
    except ParcelNotFoundError as exc:
        return parcel_error(response, status.HTTP_404_NOT_FOUND, "PARCEL_NOT_FOUND", str(exc))
    except SQLAlchemyError:
        return database_error(response, "Unable to retrieve parcel")


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[ParcelDetailResponse],
    responses={
        500: {"model": ApiResponse[ParcelDetailResponse]}
    }
)
async def create_parcel(
    data: ParcelCreateRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    response: Response
):
    try:
        res_data = await parcel_service.create_parcel(db, data)
        return ApiResponse(success=True, data=res_data)
    except SQLAlchemyError:
        return database_error(response, "Unable to create parcel")


@router.patch(
    "/{parcel_id}/status", response_model=ApiResponse[ParcelDetailResponse],
    responses={
        404: {"model": ApiResponse[ParcelDetailResponse]},
        409: {"model": ApiResponse[ParcelDetailResponse]},
        500: {"model": ApiResponse[ParcelDetailResponse]}
    }
)
async def patch_parcel(
    parcel_id: int,
    data: ParcelStatusUpdateRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    rc: Annotated[redis.Redis, Depends(get_redis)],
    response: Response
):
    try:
        res_data = await parcel_service.patch_parcel(db, rc, parcel_id, data.status)
        return ApiResponse(success=True, data=res_data)
    except ParcelNotFoundError as exc:
        return parcel_error(response, status.HTTP_404_NOT_FOUND, "PARCEL_NOT_FOUND", str(exc))
    except InvalidParcelStatusTransitionError as exc:
        return parcel_error(response, status.HTTP_409_CONFLICT, "INVALID_STATUS_TRANSITION", str(exc))
    except SQLAlchemyError:
        return database_error(response, "Unable to update parcel")
