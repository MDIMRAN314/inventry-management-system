from uuid import UUID

from fastapi import Depends, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.errors import AppError
from app.core.security import decode_access_token
from app.models.user import User
from app.services.auth_service import AuthService

bearer_scheme = HTTPBearer(auto_error=False)
auth_service = AuthService()


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials:
        raise _authentication_error()

    payload = decode_access_token(credentials.credentials)
    subject = payload.get("sub") if payload else None

    if not subject:
        raise _authentication_error()

    try:
        user_id = UUID(subject)
    except ValueError as exc:
        raise _authentication_error() from exc

    return auth_service.get_active_user(db, user_id)


def _authentication_error() -> AppError:
    return AppError(
        code="UNAUTHORIZED",
        message="Authentication is required.",
        status_code=status.HTTP_401_UNAUTHORIZED,
    )

__all__ = ["get_current_user", "get_db"]
