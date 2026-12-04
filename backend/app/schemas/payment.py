from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


PaymentStatus = Literal[
    "Pending",
    "Paid",
    "Failed",
    "Partially Paid",
    "Refunded",
    "Partially Refunded",
]


class PaymentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reservation_id: UUID
    payment_method: str = Field(min_length=1, max_length=30)
    payment_provider: str = Field(min_length=1, max_length=30)


class PaymentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    transaction_reference: str | None = Field(
        default=None,
        max_length=255,
    )


class PaymentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    reservation_id: UUID
    amount: Decimal
    currency: str
    payment_method: str
    payment_provider: str
    transaction_reference: str | None
    payment_status: PaymentStatus
    paid_at: datetime | None
    created_at: datetime
    updated_at: datetime
