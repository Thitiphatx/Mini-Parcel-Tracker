from datetime import datetime
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator
from app.models.parcel import ParcelStatus

ParcelSortField = Literal["tracking_number", "sender_name", "receiver_name", "destination", "status", "created_at"]
SortOrder = Literal["asc", "desc"]

class ParcelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tracking_number: str
    sender_name: str
    receiver_name: str
    destination: str
    status: ParcelStatus
    created_at: datetime
    
class ParcelDetailResponse(ParcelResponse):
    updated_at: datetime
    
class ParcelFilter(BaseModel):
    tracking_number: str | None = None
    sender_name: str | None = None
    receiver_name: str | None = None
    status: list[ParcelStatus] | None = None
    destination: str | None = None
    from_created_at: datetime | None = None
    to_created_at: datetime | None = None
    sort_by: ParcelSortField = "created_at"
    sort_order: SortOrder = "desc"
    page: int = Field(default=1, ge=1)
    size: int = Field(default=10, ge=1, le=100)

    @model_validator(mode="before")
    @classmethod
    def normalize_status_parameters(cls, values):
        if isinstance(values, dict) and "status[]" in values:
            values = values.copy()
            bracketed = values.pop("status[]")
            statuses = values.get("status") or []
            if not isinstance(statuses, list):
                statuses = [statuses]
            if not isinstance(bracketed, list):
                bracketed = [bracketed]
            values["status"] = statuses + bracketed
        return values

    @model_validator(mode="after")
    def validate_ranges(self):
        start, end = (self.from_created_at, self.to_created_at)
        if start is not None and end is not None:
            try:
                if start > end:
                    raise ValueError("Date range start must not exceed its end")
            except TypeError as exc:
                raise ValueError("Date range must use consistent timezone offsets") from exc
        return self


class ParcelCreateRequest(BaseModel):
    sender_name: Annotated[str, StringConstraints(min_length=1, max_length=100)]
    receiver_name: Annotated[str, StringConstraints(min_length=1, max_length=100)]
    destination: Annotated[str, StringConstraints(min_length=1, max_length=100)]


class ParcelStatusUpdateRequest(BaseModel):
    status: ParcelStatus
