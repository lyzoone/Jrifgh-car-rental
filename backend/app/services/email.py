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


def send_guest_review_invitation_email(
    *,
    recipient: str,
    reservation_number: str,
    review_url: str,
    expires_in_days: int,
) -> bool:
    """Invite a guest to review a completed reservation."""
    settings = get_settings()
    if not all(
        (
            settings.public_app_url,
            settings.mail_smtp_host,
            settings.mail_from_email,
        )
    ):
        logger.warning(
            "Guest review invitation was not sent because mail settings are incomplete."
        )
        return False

    message = EmailMessage()
    message["Subject"] = f"How was your JRIFGH rental? ({reservation_number})"
    message["From"] = settings.mail_from_email
    message["To"] = recipient
    message.set_content(
        "Thank you for choosing JRIFGH.\n\n"
        f"Your reservation {reservation_number} is complete. "
        "We would appreciate your feedback.\n\n"
        f"Share your review here:\n{review_url}\n\n"
        f"This secure review link expires in {expires_in_days} days "
        "and can only be used once.\n\n"
        "JRIFGH Car Rental"
    )
    message.add_alternative(
        f"""<!doctype html>
<html>
  <body style="font-family:Arial,sans-serif;color:#263b43;line-height:1.6">
    <h2 style="color:#174c58">How was your JRIFGH rental?</h2>
    <p>Your reservation <strong>{reservation_number}</strong> is complete.</p>
    <p>We would appreciate your feedback about your experience.</p>
    <p><a href="{review_url}" style="display:inline-block;background:#08717d;color:#fff;padding:12px 18px;text-decoration:none;border-radius:6px">Write a Review</a></p>
    <p>This secure link expires in {expires_in_days} days and can only be used once.</p>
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
        logger.exception("Unable to deliver guest review invitation email.")
        return False


def send_password_reset_email(
    *,
    recipient: str,
    reset_url: str,
    expires_in_minutes: int,
) -> bool:
    """Send a time-limited password-reset link."""
    from html import escape

    settings = get_settings()

    if not all(
        (
            settings.public_app_url,
            settings.mail_smtp_host,
            settings.mail_from_email,
        )
    ):
        logger.warning("Password-reset email skipped: mail settings are incomplete.")
        return False

    safe_url = escape(reset_url, quote=True)

    message = EmailMessage()
    message["Subject"] = "Reset your JRIFGH account password"
    message["From"] = settings.mail_from_email
    message["To"] = recipient
    message.set_content(
        "We received a request to reset your JRIFGH account password.\n\n"
        f"Use this secure link to choose a new password:\n{reset_url}\n\n"
        f"This link expires in {expires_in_minutes} minutes and can only be used once.\n\n"
        "If you did not request this change, you can ignore this email.\n\n"
        "JRIFGH Car Rental"
    )
    message.add_alternative(
        f"""<!doctype html>
<html>
  <body style="font-family:Arial,sans-serif;color:#263b43;line-height:1.6">
    <h2 style="color:#174c58">Reset your password</h2>
    <p>We received a request to reset your JRIFGH account password.</p>
    <p><a href="{safe_url}" style="display:inline-block;background:#08717d;color:#fff;padding:12px 18px;text-decoration:none;border-radius:6px">Reset Password</a></p>
    <p>This secure link expires in {expires_in_minutes} minutes and can only be used once.</p>
    <p>If you did not request this change, you can ignore this email.</p>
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
        logger.exception("Unable to deliver password-reset email.")
        return False
