from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class HeroImageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    image_url: str
    alt_text: str | None
    display_order: int
    is_active: bool
    created_at: datetime


class HeroImageUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    alt_text: str | None = Field(default=None, max_length=255)
    display_order: int | None = Field(default=None, ge=0)
    is_active: bool | None = None
