from datetime import datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


LocationType = Literal["Office", "Airport", "Other"]


class LocationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=150)
    location_type: LocationType
    address: str = Field(min_length=1)
    city: str = Field(min_length=1, max_length=100)
    country: str = Field(min_length=1, max_length=100)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180)
    pickup_available: bool = True
    return_available: bool = True
    meeting_instructions: str | None = None
    operating_hours: dict[str, Any] | None = None
    is_active: bool = True


class LocationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=150)
    location_type: LocationType | None = None
    address: str | None = Field(default=None, min_length=1)
    city: str | None = Field(default=None, min_length=1, max_length=100)
    country: str | None = Field(default=None, min_length=1, max_length=100)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180)
    pickup_available: bool | None = None
    return_available: bool | None = None
    meeting_instructions: str | None = None
    operating_hours: dict[str, Any] | None = None
    is_active: bool | None = None


class LocationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    location_type: LocationType
    address: str
    city: str
    country: str
    latitude: Decimal | None
    longitude: Decimal | None
    pickup_available: bool
    return_available: bool
    meeting_instructions: str | None
    operating_hours: dict[str, Any] | None
    is_active: bool
    created_at: datetime
    updated_at: datetime