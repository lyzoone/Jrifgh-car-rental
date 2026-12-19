from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class HomepageContentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    tagline: str
    headline: str
    description: str
    updated_at: datetime


class HomepageContentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tagline: str = Field(min_length=1, max_length=120)
    headline: str = Field(min_length=1, max_length=180)
    description: str = Field(min_length=1, max_length=1000)
