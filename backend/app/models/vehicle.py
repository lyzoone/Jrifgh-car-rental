from __future__ import annotations

import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, DateTime, Numeric, SmallInteger, String, Text, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Vehicle(Base):
    """A vehicle available for rental."""

    __tablename__ = "vehicles"
    __table_args__ = (
        CheckConstraint("daily_rate >= 0", name="ck_vehicles_daily_rate_nonnegative"),
        CheckConstraint("seats > 0", name="ck_vehicles_seats_positive"),
        CheckConstraint("doors > 0", name="ck_vehicles_doors_positive"),
        CheckConstraint("luggage_capacity >= 0", name="ck_vehicles_luggage_nonnegative"),
        CheckConstraint(
            "availability_status IN ('Available', 'Rented', 'Maintenance')",
            name="ck_vehicles_availability_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    brand: Mapped[str] = mapped_column(String(50), nullable=False)
    model: Mapped[str] = mapped_column(String(50), nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)
    year: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    doors: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=4, server_default="4")
    daily_rate: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    transmission: Mapped[str] = mapped_column(String(20), nullable=False)
    fuel_type: Mapped[str] = mapped_column(String(20), nullable=False)
    seats: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    luggage_capacity: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    availability_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="Available", server_default="Available"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    reservations: Mapped[list[Reservation]] = relationship(back_populates="vehicle")
    photos: Mapped[list[VehiclePhoto]] = relationship(
        back_populates="vehicle", cascade="all, delete-orphan", order_by="VehiclePhoto.display_order"
    )
