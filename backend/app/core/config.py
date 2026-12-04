from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr, Field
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

    # Database configuration
    database_url: SecretStr | None = None

    # JWT authentication configuration
    jwt_secret_key: SecretStr = Field(min_length=64)
    jwt_algorithm: Literal["HS256"] = "HS256"
    access_token_expire_minutes: int = Field(default=15, gt=0)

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