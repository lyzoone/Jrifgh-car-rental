from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


RuleType = Literal[
    "Seasonal",
    "Duration Discount",
    "Additional Charge",
]

AdjustmentType = Literal[
    "Fixed Amount",
    "Percentage",
]


class PricingRuleCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=150)
    rule_type: RuleType
    description: str | None = None
    adjustment_type: AdjustmentType
    adjustment_value: Decimal = Field(
        ge=0,
        max_digits=10,
        decimal_places=2,
    )
    start_date: date | None = None
    end_date: date | None = None
    minimum_rental_days: int | None = Field(default=None, gt=0)
    maximum_rental_days: int | None = Field(default=None, gt=0)
    is_active: bool = True

    @model_validator(mode="after")
    def validate_rule_ranges(self):
        if (
            self.start_date is not None
            and self.end_date is not None
            and self.end_date < self.start_date
        ):
            raise ValueError("End date cannot be before start date")

        if (
            self.minimum_rental_days is not None
            and self.maximum_rental_days is not None
            and self.maximum_rental_days < self.minimum_rental_days
        ):
            raise ValueError(
                "Maximum rental days cannot be less than minimum rental days"
            )

        return self


class PricingRuleUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=150)
    rule_type: RuleType | None = None
    description: str | None = None
    adjustment_type: AdjustmentType | None = None
    adjustment_value: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=10,
        decimal_places=2,
    )
    start_date: date | None = None
    end_date: date | None = None
    minimum_rental_days: int | None = Field(default=None, gt=0)
    maximum_rental_days: int | None = Field(default=None, gt=0)
    is_active: bool | None = None

    @model_validator(mode="after")
    def validate_rule_ranges(self):
        if (
            self.start_date is not None
            and self.end_date is not None
            and self.end_date < self.start_date
        ):
            raise ValueError("End date cannot be before start date")

        if (
            self.minimum_rental_days is not None
            and self.maximum_rental_days is not None
            and self.maximum_rental_days < self.minimum_rental_days
        ):
            raise ValueError(
                "Maximum rental days cannot be less than minimum rental days"
            )

        return self


class PricingRuleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    rule_type: RuleType
    description: str | None
    adjustment_type: AdjustmentType
    adjustment_value: Decimal
    start_date: date | None
    end_date: date | None
    minimum_rental_days: int | None
    maximum_rental_days: int | None
    is_active: bool
    created_at: datetime
    updated_at: datetime
