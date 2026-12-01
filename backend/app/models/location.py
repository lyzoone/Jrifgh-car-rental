from __future__ import annotations
import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy import Boolean, CheckConstraint, DateTime, Numeric, String, Text, Uuid, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base

class Location(Base):
    __tablename__ = "locations"
    __table_args__ = (
        CheckConstraint("location_type IN ('Office', 'Airport', 'Other')", name="ck_locations_type"),
        CheckConstraint("latitude IS NULL OR latitude BETWEEN -90 AND 90", name="ck_locations_latitude_range"),
        CheckConstraint("longitude IS NULL OR longitude BETWEEN -180 AND 180", name="ck_locations_longitude_range"),
    )
    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    location_type: Mapped[str] = mapped_column(String(30), nullable=False)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    country: Mapped[str] = mapped_column(String(100), nullable=False)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7), nullable=True)
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7), nullable=True)
    pickup_available: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default="true")
    return_available: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default="true")
    meeting_instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    operating_hours: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default="true")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    pickup_reservations: Mapped[list[Reservation]] = relationship(back_populates="pickup_location", foreign_keys="Reservation.pickup_location_id")
    return_reservations: Mapped[list[Reservation]] = relationship(back_populates="return_location", foreign_keys="Reservation.return_location_id")
