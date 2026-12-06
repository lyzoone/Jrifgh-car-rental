from __future__ import annotations
import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, Numeric, String, Text, Uuid, func, text
from sqlalchemy.dialects.postgresql import ExcludeConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base

class Reservation(Base):
    __tablename__ = "reservations"
    __table_args__ = (
    CheckConstraint("return_datetime > pickup_datetime", name="ck_reservations_return_after_pickup"),
    CheckConstraint("rental_days > 0", name="ck_reservations_rental_days_positive"),
    CheckConstraint("daily_rate >= 0 AND base_amount >= 0 AND discount_amount >= 0 AND additional_charges >= 0 AND tax_amount >= 0 AND total_price >= 0", name="ck_reservations_amounts_nonnegative"),
    CheckConstraint("reservation_status IN ('Pending', 'Confirmed', 'Cancelled', 'Completed')", name="ck_reservations_status"),
    ExcludeConstraint(

        ("vehicle_id", "="),
        (text("tstzrange(pickup_datetime, return_datetime, '[)')"), "&&"),
        where=text("reservation_status IN ('Pending', 'Confirmed')"),
        using="gist",
        name="ex_reservations_no_active_vehicle_overlap",
    ),
)
    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    reservation_number: Mapped[str] = mapped_column(String(30), nullable=False, unique=True)
    customer_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("customers.id", ondelete="RESTRICT"), nullable=False)
    vehicle_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("vehicles.id", ondelete="RESTRICT"), nullable=False)
    pickup_location_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("locations.id", ondelete="RESTRICT"), nullable=False)
    return_location_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("locations.id", ondelete="RESTRICT"), nullable=False)
    pickup_datetime: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    return_datetime: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    rental_days: Mapped[int] = mapped_column(Integer, nullable=False)
    daily_rate: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False)
    base_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    discount_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=Decimal("0"))
    additional_charges: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=Decimal("0"))
    tax_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=Decimal("0"))
    total_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    reservation_status: Mapped[str] = mapped_column(String(20), nullable=False, default="Pending", server_default="Pending")
    special_requests: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    customer: Mapped[Customer] = relationship(back_populates="reservations")
    vehicle: Mapped[Vehicle] = relationship(back_populates="reservations")
    pickup_location: Mapped[Location] = relationship(back_populates="pickup_reservations", foreign_keys=[pickup_location_id])
    return_location: Mapped[Location] = relationship(back_populates="return_reservations", foreign_keys=[return_location_id])
    payments: Mapped[list[Payment]] = relationship(back_populates="reservation")
    status_history: Mapped[list[ReservationStatusHistory]] = relationship(back_populates="reservation")
    pricing_rule_links: Mapped[list[ReservationPricingRule]] = relationship(back_populates="reservation")
