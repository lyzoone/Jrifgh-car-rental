import logging
import smtplib
from email.message import EmailMessage

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def send_guest_reservation_access_email(
    *,
    recipient: str,
    reservation_number: str,
    access_url: str,
    expires_in_days: int,
) -> bool:
    """Send a guest's private reservation link through configured SMTP."""
    settings = get_settings()
    if not all(
        (
            settings.public_app_url,
            settings.mail_smtp_host,
            settings.mail_from_email,
        )
    ):
        logger.warning(
            "Guest reservation email was not sent because mail settings are incomplete."
        )
        return False

    message = EmailMessage()
    message["Subject"] = f"Your JRIFGH reservation {reservation_number}"
    message["From"] = settings.mail_from_email
    message["To"] = recipient
    message.set_content(
        "Thank you for choosing JRIFGH. Your reservation request has been received.\n\n"
        f"Open your private reservation page using this secure link:\n{access_url}\n\n"
        f"This link expires in {expires_in_days} days. Keep it private and do not forward it.\n\n"
        "Your reservation is pending. Payment and final confirmation are not complete.\n\n"
        "JRIFGH Car Rental"
    )
    message.add_alternative(
        f"""<!doctype html>
<html>
  <body style="font-family:Arial,sans-serif;color:#263b43;line-height:1.6">
    <h2 style="color:#174c58">Your reservation request was received</h2>
    <p>Thank you for choosing JRIFGH. Your reference is <strong>{reservation_number}</strong>.</p>
    <p><a href="{access_url}" style="display:inline-block;background:#08717d;color:#fff;padding:12px 18px;text-decoration:none;border-radius:6px">View My Reservation</a></p>
    <p>This private link expires in {expires_in_days} days. Keep it private and do not forward it.</p>
    <p>Your reservation is pending. Payment and final confirmation are not complete.</p>
    <p>JRIFGH Car Rental</p>
  </body>
</html>""",
        subtype="html",
    )

    try:
        with smtplib.SMTP(
            settings.mail_smtp_host,
            settings.mail_smtp_port,
            timeout=20,
        ) as server:
            server.starttls()
            if settings.mail_smtp_username and settings.mail_smtp_password:
                server.login(
                    settings.mail_smtp_username,
                    settings.mail_smtp_password.get_secret_value(),
                )
            server.send_message(message)
        return True
    except Exception:
        logger.exception("Unable to deliver guest reservation email.")
        return False
