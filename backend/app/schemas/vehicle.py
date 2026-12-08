from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.vehicle_photo import VehiclePhotoRead


AvailabilityStatus = Literal["Available", "Rented", "Maintenance"]


class VehicleCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=100)
    brand: str = Field(min_length=1, max_length=50)
    model: str = Field(min_length=1, max_length=50)
    category: str = Field(min_length=1, max_length=50)
    year: int | None = Field(default=None, gt=0)
    doors: int = Field(default=4, gt=0)
    daily_rate: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    transmission: str = Field(min_length=1, max_length=20)
    fuel_type: str = Field(min_length=1, max_length=20)
    seats: int = Field(gt=0)
    luggage_capacity: int = Field(ge=0)
    description: str | None = None
    availability_status: AvailabilityStatus = "Available"


class VehicleUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=100)
    brand: str | None = Field(default=None, min_length=1, max_length=50)
    model: str | None = Field(default=None, min_length=1, max_length=50)
    category: str | None = Field(default=None, min_length=1, max_length=50)
    year: int | None = Field(default=None, gt=0)
    doors: int | None = Field(default=None, gt=0)
    daily_rate: Decimal | None = Field(
        default=None, ge=0, max_digits=10, decimal_places=2
    )
    transmission: str | None = Field(default=None, min_length=1, max_length=20)
    fuel_type: str | None = Field(default=None, min_length=1, max_length=20)
    seats: int | None = Field(default=None, gt=0)
    luggage_capacity: int | None = Field(default=None, ge=0)
    description: str | None = None
    availability_status: AvailabilityStatus | None = None


class VehicleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    brand: str
    model: str
    category: str
    year: int | None
    doors: int
    daily_rate: Decimal
    transmission: str
    fuel_type: str
    seats: int
    luggage_capacity: int
    description: str | None
    availability_status: AvailabilityStatus
    created_at: datetime
    updated_at: datetime
    photos: list[VehiclePhotoRead] = Field(default_factory=list)
