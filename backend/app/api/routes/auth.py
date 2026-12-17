import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.core.security import (
    create_access_token,
    hash_password,
    verify_password,
)
from app.db.session import get_db
from app.models import PasswordResetToken
from app.services.email import send_password_reset_email
from app.services.auth_rate_limit import consume_rate_limits, clear_rate_limits
from app.models import Customer, User
from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    PasswordResetConfirm,
    PasswordResetRequest,
    RegisterRequest,
    RegisterResponse,
)


def _shared_cookie_domain() -> str | None:
    """Return the production root domain for the API-only session cookie."""
    settings = get_settings()
    if settings.environment != "production" or not settings.public_app_url:
        return None
    hostname = urlsplit(settings.public_app_url).hostname
    if not hostname:
        return None
    hostname = hostname.lower().rstrip(".")
    for prefix in ("www.", "api."):
        if hostname.startswith(prefix):
            hostname = hostname[len(prefix):]
    return f".{hostname}" if hostname else None


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_customer(
    data: RegisterRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    allowed, _ = consume_rate_limits(db, [("register_ip", request.client.host if request.client else "unknown")], limit=5, window_seconds=3600)
    if not allowed:
        raise HTTPException(status_code=429, detail="Too many registration attempts. Please try again later.")

    email = str(data.email).strip().lower()

    existing_user = db.scalar(
        select(User.id).where(func.lower(User.email) == email)
    )

    existing_customer = db.scalar(
        select(Customer.id).where(func.lower(Customer.email) == email)
    )

    if existing_user is not None or existing_customer is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    password_hash = hash_password(data.password)

    customer_data = data.model_dump(exclude={"password"})
    customer_data["email"] = email

    customer = Customer(**customer_data)

    user = User(
        customer=customer,
        email=email,
        password_hash=password_hash,
        role="Customer",
    )

    try:
        db.add(customer)
        db.add(user)
        db.commit()

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Registration could not be completed. This email may already be in use.",
        )

    except Exception:
        db.rollback()
        raise

    db.refresh(customer)
    db.refresh(user)

    return RegisterResponse(
        message="Customer registered successfully.",
        user_id=user.id,
        customer=customer,
    )


@router.post(
    "/login",
    response_model=LoginResponse,
    status_code=status.HTTP_200_OK,
)
def login(
    data: LoginRequest,
    response: Response,
    request: Request,
    db: Session = Depends(get_db),
):
    email = str(data.email).strip().lower()
    allowed, rate_limit_keys = consume_rate_limits(db, [("login_email", email), ("login_ip", request.client.host if request.client else "unknown")], limit=5, window_seconds=900)
    if not allowed:
        raise HTTPException(status_code=429, detail="Too many login attempts. Please try again later.")

    user = db.scalar(
        select(User).where(func.lower(User.email) == email)
    )

    if user is None or not verify_password(
        data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )

    clear_rate_limits(db, rate_limit_keys)
    settings = get_settings()

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    access_token = create_access_token(
        subject=str(user.id),
        token_version=user.token_version,
    )

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=settings.environment == "production",
        samesite="lax",
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
    )
    shared_domain = _shared_cookie_domain()
    if shared_domain:
        response.set_cookie(
            key="api_access_token",
            value=access_token,
            domain=shared_domain,
            httponly=True,
            secure=True,
            samesite="lax",
            max_age=settings.access_token_expire_minutes * 60,
            path="/",
        )

    return LoginResponse(
        message="Login successful.",
        user_id=user.id,
        email=user.email,
        role=user.role,
    )


@router.get(
    "/me",
    response_model=LoginResponse,
    status_code=status.HTTP_200_OK,
)
def get_authenticated_account(
    current_user: User = Depends(get_current_user),
):
    """Return safe identity details for the currently authenticated account."""

    return LoginResponse(
        message="Authentication verified.",
        user_id=current_user.id,
        email=current_user.email,
        role=current_user.role,
    )


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
)
def logout(response: Response):
    """Clear the customer's authentication cookie."""

    settings = get_settings()

    response.delete_cookie(
        key="access_token",
        httponly=True,
        secure=settings.environment == "production",
        samesite="lax",
        path="/",
    )
    shared_domain = _shared_cookie_domain()
    if shared_domain:
        response.delete_cookie(
            key="api_access_token",
            domain=shared_domain,
            httponly=True,
            secure=True,
            samesite="lax",
            path="/",
        )

    return {"message": "Logout successful."}



@router.post("/password-reset/request", status_code=status.HTTP_200_OK)
def request_password_reset(
    data: PasswordResetRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """Send a password-reset link without revealing whether an account exists."""

    generic_message = (
        "If an active account exists for that email, "
        "a password-reset link will be sent."
    )
    email = str(data.email).strip().lower()
    allowed, _ = consume_rate_limits(db, [("reset_email", email), ("reset_ip", request.client.host if request.client else "unknown")], limit=3, window_seconds=3600)
    if not allowed:
        raise HTTPException(status_code=429, detail="Too many password-reset requests. Please try again later.")

    user = db.scalar(
        select(User)
        .where(func.lower(User.email) == email)
        .with_for_update()
    )

    if user is None or not user.is_active:
        return {"message": generic_message}

    raw_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    expires_in_minutes = 30
    now = datetime.now(timezone.utc)

    db.execute(
        delete(PasswordResetToken).where(
            PasswordResetToken.user_id == user.id
        )
    )

    reset_token = PasswordResetToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=now + timedelta(minutes=expires_in_minutes),
    )
    db.add(reset_token)
    db.commit()

    settings = get_settings()
    if settings.public_app_url:
        reset_url = (
            f"{settings.public_app_url.rstrip('/')}"
            f"/reset-password?token={raw_token}"
        )
        send_password_reset_email(
            recipient=user.email,
            reset_url=reset_url,
            expires_in_minutes=expires_in_minutes,
        )

    return {"message": generic_message}


@router.post("/password-reset/confirm", status_code=status.HTTP_200_OK)
def confirm_password_reset(
    data: PasswordResetConfirm,
    db: Session = Depends(get_db),
):
    """Consume a valid reset token and update the account password."""

    token_hash = hashlib.sha256(
        data.token.encode("utf-8")
    ).hexdigest()

    reset_token = db.scalar(
        select(PasswordResetToken)
        .where(PasswordResetToken.token_hash == token_hash)
        .with_for_update()
    )

    now = datetime.now(timezone.utc)

    if (
        reset_token is None
        or reset_token.used_at is not None
        or reset_token.expires_at <= now
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password-reset link is invalid or expired.",
        )

    user = db.scalar(
        select(User)
        .where(User.id == reset_token.user_id)
        .with_for_update()
    )

    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password-reset link is invalid or expired.",
        )

    user.password_hash = hash_password(data.new_password)
    user.token_version += 1
    reset_token.used_at = now

    db.commit()

    return {"message": "Your password has been reset successfully."}
