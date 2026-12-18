from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, model_validator
from app.models.parcel import ParcelStatus


class ParcelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    tracking_number: str
    sender_name: str
    receiver_name: str
    destination: str
    status: ParcelStatus
    created_at: datetime
    
class ParcelDetailResponse(ParcelResponse):
    id: int
    destination: str
    updated_at: datetime
    
class ParcelFilter(BaseModel):
    id: int | None = None
    tracking_number: str | None = None
    sender_name: str | None = None
    receiver_name: str | None = None
    status: list[ParcelStatus] | None = None
    destination: str | None = None
    from_created_at: datetime | None = None
    to_created_at: datetime | None = None
    page: int = Field(default=1, ge=1)
    size: int = Field(default=10, ge=1, le=100)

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
    sender_name: str
    receiver_name: str
    destination: str


class ParcelPatchRequest(BaseModel):
    status: ParcelStatus
