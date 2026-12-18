import logging
from typing import Annotated
from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.api_response import ApiResponse, ErrorResponse, Page
from app.schemas.parcel import (
    ParcelCreateRequest, ParcelDetailResponse, ParcelFilter, ParcelPatchRequest, ParcelResponse,
)
from app.services import parcel_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/parcels", tags=["Parcels"])


@router.get("", response_model=ApiResponse[Page[ParcelResponse]],
            responses={500: {"model": ApiResponse[Page[ParcelResponse]]}})
def get_parcels(filters: Annotated[ParcelFilter, Query()],
                db: Annotated[Session, Depends(get_db)]):
    try:
        return ApiResponse(success=True, data=parcel_service.get_parcels(db, filters))
    except SQLAlchemyError:
        logger.exception("Failed to retrieve parcels")
        response = ApiResponse[Page[ParcelResponse]](
            success=False,
            error=ErrorResponse(code="DATABASE_ERROR", message="Unable to retrieve parcels"),
        )
        return JSONResponse(status_code=500, content=response.model_dump(mode="json"))


def parcel_error(status_code: int, code: str, message: str) -> JSONResponse:
    response = ApiResponse[ParcelDetailResponse](
        success=False, error=ErrorResponse(code=code, message=message),
    )
    return JSONResponse(status_code=status_code, content=response.model_dump(mode="json"))


@router.post("", status_code=status.HTTP_201_CREATED,
             response_model=ApiResponse[ParcelDetailResponse])
def create_parcel(data: ParcelCreateRequest, db: Annotated[Session, Depends(get_db)]):
    try:
        return ApiResponse(success=True, data=parcel_service.create_parcel(db, data))
    except SQLAlchemyError:
        logger.exception("Failed to create parcel")
        return parcel_error(500, "DATABASE_ERROR", "Unable to create parcel")


@router.patch("/{parcel_id}", response_model=ApiResponse[ParcelDetailResponse],
              responses={404: {"model": ApiResponse[ParcelDetailResponse]}})
def patch_parcel(parcel_id: int, data: ParcelPatchRequest,
                 db: Annotated[Session, Depends(get_db)]):
    try:
        parcel = parcel_service.patch_parcel(db, parcel_id, data.status)
        if parcel is None:
            return parcel_error(404, "PARCEL_NOT_FOUND", "Parcel not found")
        return ApiResponse(success=True, data=parcel)
    except SQLAlchemyError:
        logger.exception("Failed to update parcel")
        return parcel_error(500, "DATABASE_ERROR", "Unable to update parcel")
