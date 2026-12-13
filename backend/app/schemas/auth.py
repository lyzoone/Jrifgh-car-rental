from typing import Literal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

from app.schemas.customer import CustomerCreate, CustomerRead


class RegisterRequest(CustomerCreate):
    """Validate customer registration information."""

    password: str = Field(
        min_length=12,
        max_length=128,
    )


class RegisterResponse(BaseModel):
    """Return safe information after successful registration."""

    message: str
    user_id: UUID
    customer: CustomerRead


class LoginRequest(BaseModel):
    """Validate customer login information."""

    email: EmailStr
    password: str = Field(
        min_length=1,
        max_length=128,
    )

    model_config = {"extra": "forbid"}


class LoginResponse(BaseModel):
    """Return safe account information after successful login."""

    message: str
    user_id: UUID
    email: EmailStr
    role: Literal["Customer", "Admin"]


class PasswordResetRequest(BaseModel):
    """Validate a password-reset request."""

    email: EmailStr

    model_config = {"extra": "forbid"}


class PasswordResetConfirm(BaseModel):
    """Validate a password-reset token and new password."""

    token: str = Field(min_length=32, max_length=256)
    new_password: str = Field(min_length=12, max_length=128)

    model_config = {"extra": "forbid"}
