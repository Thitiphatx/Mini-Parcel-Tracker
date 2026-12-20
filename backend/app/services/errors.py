class ParcelServiceError(Exception):
    pass


class ParcelNotFoundError(ParcelServiceError):
    def __init__(self):
        super().__init__("Parcel not found")


class InvalidParcelStatusTransitionError(ParcelServiceError):
    def __init__(self, current: str, requested: str):
        super().__init__(f"Cannot change parcel status from {current} to {requested}")
