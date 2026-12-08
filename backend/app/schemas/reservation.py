from datetime import datetime
from decimal import Decimal
from typing import Literal
from pydantic import EmailStr
from zoneinfo import ZoneInfo
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


ReservationStatus = Literal[
    "Pending",
    "Confirmed",
    "Cancelled",
    "Completed",
]


def validate_timezone(value: datetime) -> datetime:
    # Naive booking form values represent local time in Morocco.
    # Explicit offsets from API clients are preserved.
    if value.utcoffset() is None:
        return value.replace(tzinfo=ZoneInfo("Africa/Casablanca"))
    return value


class ReservationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vehicle_id: UUID
    pickup_location_id: UUID
    return_location_id: UUID
    pickup_datetime: datetime
    return_datetime: datetime
    special_requests: str | None = None

    @field_validator("pickup_datetime", "return_datetime")
    @classmethod
    def require_timezone(cls, value: datetime) -> datetime:
        return validate_timezone(value)

    @model_validator(mode="after")
    def validate_rental_period(self):
        if self.return_datetime <= self.pickup_datetime:
            raise ValueError("Return datetime must be after pickup datetime")
        return self


class ReservationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pickup_location_id: UUID | None = None
    return_location_id: UUID | None = None
    pickup_datetime: datetime | None = None
    return_datetime: datetime | None = None
    special_requests: str | None = None

    @field_validator(
        "pickup_location_id",
        "return_location_id",
        "pickup_datetime",
        "return_datetime",
        mode="before",
    )
    @classmethod
    def reject_null_booking_fields(cls, value):
        if value is None:
            raise ValueError("This field cannot be null")
        return value

    @field_validator("pickup_datetime", "return_datetime")
    @classmethod
    def require_timezone(cls, value: datetime | None):
        return validate_timezone(value)

    @model_validator(mode="after")
    def validate_rental_period(self):
        if (
            self.pickup_datetime is not None
            and self.return_datetime is not None
            and self.return_datetime <= self.pickup_datetime
        ):
            raise ValueError("Return datetime must be after pickup datetime")
        return self


class ReservationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    reservation_number: str
    customer_id: UUID
    vehicle_id: UUID
    pickup_location_id: UUID
    return_location_id: UUID
    pickup_datetime: datetime
    return_datetime: datetime
    rental_days: int
    daily_rate: Decimal
    currency: str
    base_amount: Decimal
    discount_amount: Decimal
    additional_charges: Decimal
    tax_amount: Decimal
    total_price: Decimal
    reservation_status: ReservationStatus
    special_requests: str | None
    created_at: datetime
    updated_at: datetime


class ReservationStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reservation_status: ReservationStatus
    change_reason: str | None = Field(default=None, max_length=500)


class ReservationStatusHistoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    reservation_id: UUID
    old_status: ReservationStatus | None
    new_status: ReservationStatus
    changed_by_user_id: UUID | None
    changed_by_email: str | None = None
    changed_by_role: str | None = None
    change_reason: str | None
    created_at: datetime


class ReservationQuote(BaseModel):
    """Server-calculated rental quote; requesting one does not create a reservation."""

    rental_days: int
    daily_rate: Decimal
    currency: str
    base_amount: Decimal
    discount_amount: Decimal
    additional_charges: Decimal
    tax_amount: Decimal
    total_price: Decimal


class GuestReservationCreate(BaseModel):
    """Contact and booking details for a reservation without an account."""
    model_config = ConfigDict(extra="forbid")
    full_name: str = Field(min_length=2, max_length=200)
    email: EmailStr
    phone: str = Field(min_length=5, max_length=30)
    vehicle_id: UUID
    pickup_location_id: UUID
    return_location_id: UUID
    pickup_datetime: datetime
    return_datetime: datetime
    special_requests: str | None = Field(default=None, max_length=2000)

    @field_validator("pickup_datetime", "return_datetime")
    @classmethod
    def require_timezone(cls, value: datetime) -> datetime:
        return validate_timezone(value)

    @model_validator(mode="after")
    def validate_rental_period(self):
        if self.return_datetime <= self.pickup_datetime:
            raise ValueError("Return datetime must be after pickup datetime")
        return self


class GuestReservationResponse(BaseModel):
    message: str
    reservation_number: str
    reservation_status: ReservationStatus
    total_price: Decimal
    currency: str
    email_sent: bool
    email_expires_at: datetime | None = None
    access_token: str = Field(min_length=32, max_length=200)


class GuestReservationAccessRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    token: str = Field(min_length=32, max_length=200)


class GuestReservationAccessResponse(BaseModel):
    reservation_number: str
    reservation_status: ReservationStatus
    customer_name: str
    vehicle_name: str
    vehicle_brand: str
    vehicle_model: str
    pickup_location: str
    return_location: str
    pickup_datetime: datetime
    return_datetime: datetime
    rental_days: int
    total_price: Decimal
    currency: str
