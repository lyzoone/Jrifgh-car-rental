"""Import ORM models so SQLAlchemy registers all mapped tables."""
from app.models.customer import Customer
from app.models.auth_rate_limit import AuthRateLimit
from app.models.guest_reservation_access import GuestReservationAccess
from app.models.guest_review_access import GuestReviewAccess
from app.models.location import Location
from app.models.password_reset_token import PasswordResetToken
from app.models.payment import Payment
from app.models.payment_webhook_event import PaymentWebhookEvent
from app.models.pricing_rule import PricingRule
from app.models.refund import Refund
from app.models.reservation import Reservation
from app.models.review import Review
from app.models.reservation_pricing_rule import ReservationPricingRule
from app.models.reservation_status_history import ReservationStatusHistory
from app.models.user import User
from app.models.vehicle import Vehicle
from app.models.vehicle_photo import VehiclePhoto
from app.models.hero_image import HeroImage
from app.models.homepage_content import HomepageContent

__all__ = ["AuthRateLimit",
    "Customer", "GuestReservationAccess", "GuestReviewAccess", "Location", "PasswordResetToken", "Payment", "PaymentWebhookEvent", "PricingRule", "Refund", "Reservation",
    "ReservationPricingRule", "ReservationStatusHistory", "Review", "User", "Vehicle", "VehiclePhoto", "HeroImage", "HomepageContent",
]
