from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class VehiclePhotoCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vehicle_id: UUID
    image_url: HttpUrl
    alt_text: str | None = Field(default=None, max_length=255)
    display_order: int = Field(default=0, ge=0)
    is_primary: bool = False


class VehiclePhotoUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    image_url: HttpUrl | None = None
    alt_text: str | None = Field(default=None, max_length=255)
    display_order: int | None = Field(default=None, ge=0)
    is_primary: bool | None = None


class VehiclePhotoRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    vehicle_id: UUID
    image_url: str
    alt_text: str | None
    display_order: int
    is_primary: bool
    created_at: datetime
