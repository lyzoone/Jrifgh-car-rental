from datetime import datetime
from uuid import UUID

from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, field_validator


class VehiclePhotoCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vehicle_id: UUID
    image_url: str

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: str) -> str:
        if value.startswith("/vehicles/") and not value.startswith("//") and ".." not in value.split("/"):
            return value
        parsed = urlsplit(value)
        if parsed.scheme in {"http", "https"} and parsed.netloc:
            return value
        raise ValueError("Use an HTTP(S) image URL or a local /vehicles/ image path.")
    alt_text: str | None = Field(default=None, max_length=255)
    display_order: int = Field(default=0, ge=0)
    is_primary: bool = False


class VehiclePhotoUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    image_url: str | None = None

    @field_validator("image_url")
    @classmethod
    def validate_optional_image_url(cls, value: str | None) -> str | None:
        if value is None:
            return value
        if value.startswith("/vehicles/") and not value.startswith("//") and ".." not in value.split("/"):
            return value
        parsed = urlsplit(value)
        if parsed.scheme in {"http", "https"} and parsed.netloc:
            return value
        raise ValueError("Use an HTTP(S) image URL or a local /vehicles/ image path.")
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
