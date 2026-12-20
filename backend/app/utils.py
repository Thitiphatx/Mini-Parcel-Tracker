from app.models.parcel import ParcelStatus
    
def parse_parcels_detail_key(parcel_id: int) -> str:
    return f"cache:parcels:detail:{parcel_id}"

ALLOWED_STATUSES = {
    ParcelStatus.PENDING: { ParcelStatus.PACKED, ParcelStatus.CANCELLED },
    ParcelStatus.PACKED: { ParcelStatus.SHIPPED, ParcelStatus.CANCELLED },
    ParcelStatus.SHIPPED: { ParcelStatus.DELIVERED },
    ParcelStatus.DELIVERED: set(),
    ParcelStatus.CANCELLED: set()
}