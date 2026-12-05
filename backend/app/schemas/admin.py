from decimal import Decimal
from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.customer import CustomerRead


class RevenueByCurrency(BaseModel):
    currency: str
    amount: Decimal


class DashboardRecentReservation(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    reservation_number: str
    customer_id: UUID
    customer_name: str
    vehicle_id: UUID
    vehicle_name: str
    reservation_status: str
    total_price: Decimal
    currency: str
    created_at: datetime


class AdminDashboardSummary(BaseModel):
    total_vehicles: int
    total_customers: int
    registered_accounts: int
    guest_profiles: int
    total_reservations: int
    total_payments: int
    pending_reservations: int
    reservation_status_counts: dict[str, int]
    vehicle_status_counts: dict[str, int]
    revenue_by_currency: list[RevenueByCurrency]
    recent_reservations: list[DashboardRecentReservation]


class AdminCustomerRead(CustomerRead):
    """Customer profile with its registered-account status for administrators."""

    is_registered: bool
    account_created_at: datetime | None
