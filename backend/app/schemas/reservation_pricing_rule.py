from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


AdjustmentType = Literal[
    "Fixed Amount",
    "Percentage",
]


class ReservationPricingRuleCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reservation_id: UUID
    pricing_rule_id: UUID
    applied_value: Decimal = Field(
        ge=0,
        max_digits=10,
        decimal_places=2,
    )
    adjustment_type: AdjustmentType
    rule_name_snapshot: str = Field(
        min_length=1,
        max_length=150,
    )


class ReservationPricingRuleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    reservation_id: UUID
    pricing_rule_id: UUID
    applied_value: Decimal
    adjustment_type: AdjustmentType
    rule_name_snapshot: str
    created_at: datetime
