from __future__ import annotations
import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Numeric, String, Uuid, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base

class ReservationPricingRule(Base):
    __tablename__ = "reservation_pricing_rules"
    __table_args__ = (
        UniqueConstraint("reservation_id", "pricing_rule_id", name="uq_reservation_pricing_rule_pair"),
        CheckConstraint("applied_value >= 0", name="ck_reservation_pricing_rules_value_nonnegative"),
        CheckConstraint("adjustment_type IN ('Fixed Amount', 'Percentage')", name="ck_reservation_pricing_rules_adjustment_type"),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    reservation_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("reservations.id", ondelete="RESTRICT"), nullable=False)
    pricing_rule_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("pricing_rules.id", ondelete="RESTRICT"), nullable=False)
    applied_value: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    adjustment_type: Mapped[str] = mapped_column(String(20), nullable=False)
    rule_name_snapshot: Mapped[str] = mapped_column(String(150), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    reservation: Mapped[Reservation] = relationship(back_populates="pricing_rule_links")
    pricing_rule: Mapped[PricingRule] = relationship(back_populates="reservation_links")
