from functools import lru_cache
from ipaddress import ip_address
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "JRIFGH Car Rental API"
    environment: Literal["development", "testing", "production"] = "development"

    # Payment processing remains in sandbox until a merchant provider is approved.
    payment_mode: Literal["sandbox", "live"] = "sandbox"
    # Keep webhook credentials separate so compromise or rotation of one provider
    # does not affect another. Provider adapters must follow official signing docs.
    charipay_webhook_secret: SecretStr | None = Field(default=None, min_length=32)
    naps_webhook_secret: SecretStr | None = Field(default=None, min_length=32)

    # Guest reservation email delivery. Secrets are supplied only through env files.
    public_app_url: str | None = None
    mail_smtp_host: str | None = None
    mail_smtp_port: int = Field(default=587, ge=1, le=65535)
    mail_smtp_username: str | None = None
    mail_smtp_password: SecretStr | None = None
    mail_from_email: str | None = None

    # Database configuration
    database_url: SecretStr | None = None

    # Private S3 storage for vehicle and homepage hero images.
    s3_bucket_name: str | None = None
    s3_region: str = "eu-west-3"

    # Region for the application infrastructure (for example, ECS and RDS).
    aws_region: str = "eu-west-3"

    # JWT authentication configuration
    jwt_secret_key: SecretStr = Field(min_length=64)
    jwt_algorithm: Literal["HS256"] = "HS256"
    access_token_expire_minutes: int = Field(default=15, gt=0)

    @model_validator(mode="after")
    def validate_production_settings(self):
        if self.environment != "production":
            return self

        if self.database_url is None:
            raise ValueError("DATABASE_URL is required in production.")

        if not self.public_app_url:
            raise ValueError("PUBLIC_APP_URL is required in production.")

        parsed = urlsplit(self.public_app_url)
        if parsed.scheme != "https" or not parsed.hostname:
            raise ValueError("PUBLIC_APP_URL must use HTTPS in production.")
        hostname = parsed.hostname.lower().rstrip(".")
        try:
            is_loopback = ip_address(hostname).is_loopback
        except ValueError:
            is_loopback = False
        if hostname == "localhost" or is_loopback:
            raise ValueError("PUBLIC_APP_URL cannot point to localhost in production.")

        mail_settings = [
            self.mail_smtp_host,
            self.mail_smtp_username,
            self.mail_smtp_password,
            self.mail_from_email,
        ]
        if any(mail_settings) and not all(mail_settings):
            raise ValueError("SMTP configuration must be complete when enabled.")

        return self

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Return one cached settings instance for the application."""
    return Settings()
