from __future__ import annotations
import uuid
from datetime import date, datetime
from decimal import Decimal
from sqlalchemy import Boolean, CheckConstraint, Date, DateTime, Integer, Numeric, String, Text, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base

class PricingRule(Base):
    __tablename__ = "pricing_rules"
    __table_args__ = (
        CheckConstraint("rule_type IN ('Seasonal', 'Duration Discount', 'Additional Charge')", name="ck_pricing_rules_type"),
        CheckConstraint("adjustment_type IN ('Fixed Amount', 'Percentage')", name="ck_pricing_rules_adjustment_type"),
        CheckConstraint("adjustment_value >= 0", name="ck_pricing_rules_value_nonnegative"),
        CheckConstraint("start_date IS NULL OR end_date IS NULL OR end_date >= start_date", name="ck_pricing_rules_date_range"),
        CheckConstraint("minimum_rental_days IS NULL OR minimum_rental_days > 0", name="ck_pricing_rules_min_days_positive"),
        CheckConstraint("maximum_rental_days IS NULL OR maximum_rental_days > 0", name="ck_pricing_rules_max_days_positive"),
        CheckConstraint("minimum_rental_days IS NULL OR maximum_rental_days IS NULL OR maximum_rental_days >= minimum_rental_days", name="ck_pricing_rules_rental_day_range"),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    rule_type: Mapped[str] = mapped_column(String(30), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    adjustment_type: Mapped[str] = mapped_column(String(20), nullable=False)
    adjustment_value: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    minimum_rental_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    maximum_rental_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default="true")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    reservation_links: Mapped[list[ReservationPricingRule]] = relationship(back_populates="pricing_rule")
