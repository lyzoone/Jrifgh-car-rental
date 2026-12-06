from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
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
from app.models import Customer, User
from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    RegisterResponse,
)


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
    db: Session = Depends(get_db),
):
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
    db: Session = Depends(get_db),
):
    email = str(data.email).strip().lower()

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

    settings = get_settings()

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    access_token = create_access_token(subject=str(user.id))

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=settings.environment == "production",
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

    return {"message": "Logout successful."}
