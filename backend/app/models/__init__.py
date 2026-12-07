"""Import ORM models so SQLAlchemy registers all mapped tables."""
from app.models.customer import Customer
from app.models.guest_reservation_access import GuestReservationAccess
from app.models.location import Location
from app.models.payment import Payment
from app.models.payment_webhook_event import PaymentWebhookEvent
from app.models.pricing_rule import PricingRule
from app.models.refund import Refund
from app.models.reservation import Reservation
from app.models.reservation_pricing_rule import ReservationPricingRule
from app.models.reservation_status_history import ReservationStatusHistory
from app.models.user import User
from app.models.vehicle import Vehicle
from app.models.vehicle_photo import VehiclePhoto

__all__ = [
    "Customer", "GuestReservationAccess", "Location", "Payment", "PaymentWebhookEvent", "PricingRule", "Refund", "Reservation",
    "ReservationPricingRule", "ReservationStatusHistory", "User", "Vehicle", "VehiclePhoto",
]
