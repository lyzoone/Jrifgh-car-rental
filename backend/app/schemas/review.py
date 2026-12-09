from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


ReviewStatus = Literal["Pending", "Approved", "Rejected"]


class ReviewCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=10, max_length=2000)

    @field_validator("comment")
    @classmethod
    def validate_comment(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 10:
            raise ValueError("Please write at least 10 characters.")
        return value


class ReviewStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    review_status: Literal["Approved", "Rejected"]


class ReviewRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    reservation_id: UUID
    customer_id: UUID
    rating: int
    comment: str
    review_status: ReviewStatus
    created_at: datetime


class PublicReviewRead(BaseModel):
    id: UUID
    rating: int
    comment: str
    customer_name: str
    vehicle_name: str
    created_at: datetime


class GuestReviewSubmission(ReviewCreate):
    token: str = Field(min_length=20, max_length=200)
