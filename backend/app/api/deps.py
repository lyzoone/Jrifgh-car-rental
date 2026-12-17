from collections.abc import Callable
from uuid import UUID

import jwt
from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models import User


def get_current_user(
    access_token: str | None = Cookie(default=None),
    api_access_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
) -> User:
    """Identify and authenticate the user from the JWT cookie."""

    access_token = access_token or api_access_token

    if not access_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated.",
        )

    try:
        payload = decode_access_token(access_token)
        subject = payload.get("sub")
        user_id = UUID(subject)

    except (
        jwt.InvalidTokenError,
        ValueError,
        TypeError,
        AttributeError,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        )

    token_version = payload.get("ver")

    if type(token_version) is not int:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        )

    user = db.scalar(
        select(User).where(User.id == user_id)
    )

    if (
        user is None
        or not user.is_active
        or token_version != user.token_version
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is unavailable.",
        )

    return user


def require_role(*allowed_roles: str) -> Callable:
    """Allow access only to authenticated users with an approved role."""

    valid_roles = {"Customer", "Admin"}

    if not allowed_roles or not set(allowed_roles).issubset(valid_roles):
        raise ValueError("One or more invalid or missing roles were provided.")

    def role_checker(
        current_user: User = Depends(get_current_user),
    ) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action.",
            )

        return current_user

    return role_checker
