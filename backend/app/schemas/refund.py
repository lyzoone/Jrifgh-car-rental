from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


RefundStatus = Literal[
    "Pending",
    "Succeeded",
    "Failed",
]


class RefundCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    payment_id: UUID
    refund_reason: str | None = None


class RefundUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    refund_reason: str | None = None


class RefundRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    payment_id: UUID
    amount: Decimal
    currency: str
    refund_reason: str | None
    refund_reference: str | None
    refund_status: RefundStatus
    processed_at: datetime | None
    created_at: datetime
    updated_at: datetime
