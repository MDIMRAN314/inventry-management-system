from datetime import UTC, datetime, timedelta
from uuid import UUID

from fastapi import status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.security import (
    create_access_token,
    generate_otp,
    hash_otp,
    hash_password,
    verify_password,
)
from app.models.password_reset_otp import PasswordResetOtp
from app.models.user import User
from app.repositories.auth_repository import AuthRepository
from app.schemas.auth import AuthResponse, LoginRequest, UserCreate


class AuthService:
    def __init__(self, repository: AuthRepository | None = None) -> None:
        self.repository = repository or AuthRepository()

    def register(self, db: Session, payload: UserCreate) -> AuthResponse:
        email = payload.email.strip().lower()
        existing_user = self.repository.get_user_by_email(db, email)
        if existing_user:
            raise AppError(
                code="DUPLICATE_USER_EMAIL",
                message="An account with this email already exists.",
                status_code=status.HTTP_409_CONFLICT,
                field="email",
            )

        user = User(
            full_name=payload.full_name.strip(),
            email=email,
            password_hash=hash_password(payload.password),
        )

        try:
            created_user = self.repository.create_user(db, user)
            db.commit()
            db.refresh(created_user)
        except IntegrityError as exc:
            db.rollback()
            raise AppError(
                code="DUPLICATE_USER_EMAIL",
                message="An account with this email already exists.",
                status_code=status.HTTP_409_CONFLICT,
                field="email",
            ) from exc

        return self._build_auth_response(created_user)

    def login(self, db: Session, payload: LoginRequest) -> AuthResponse:
        user = self.repository.get_user_by_email(db, payload.email.strip().lower())
        if not user or not user.is_active or not verify_password(
            payload.password,
            user.password_hash,
        ):
            raise AppError(
                code="INVALID_CREDENTIALS",
                message="Email or password is incorrect.",
                status_code=status.HTTP_401_UNAUTHORIZED,
            )

        return self._build_auth_response(user)

    def get_active_user(self, db: Session, user_id: UUID) -> User:
        user = self.repository.get_user_by_id(db, user_id)
        if not user or not user.is_active:
            raise AppError(
                code="UNAUTHORIZED",
                message="Authentication is required.",
                status_code=status.HTTP_401_UNAUTHORIZED,
            )
        return user

    def request_password_reset(self, db: Session, email: str) -> str | None:
        user = self.repository.get_user_by_email(db, email.strip().lower())
        if not user or not user.is_active:
            return None

        settings = get_settings()
        otp = generate_otp()
        self.repository.expire_active_reset_otps(db, user.id)
        self.repository.create_password_reset_otp(
            db,
            PasswordResetOtp(
                user_id=user.id,
                otp_hash=hash_otp(user.email, otp),
                expires_at=datetime.now(UTC)
                + timedelta(minutes=settings.password_reset_otp_expire_minutes),
            ),
        )
        db.commit()
        return otp

    def confirm_password_reset(
        self,
        db: Session,
        email: str,
        otp: str,
        new_password: str,
    ) -> None:
        user = self.repository.get_user_by_email(db, email.strip().lower())
        if not user or not user.is_active:
            raise self._invalid_otp_error()

        otp_record = self.repository.get_active_reset_otp(
            db,
            user.id,
            hash_otp(user.email, otp),
        )
        if not otp_record:
            raise self._invalid_otp_error()

        settings = get_settings()
        if otp_record.attempts >= settings.password_reset_otp_attempt_limit:
            raise AppError(
                code="OTP_ATTEMPT_LIMIT_EXCEEDED",
                message="Too many invalid attempts. Request a new OTP.",
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        otp_record.consumed_at = datetime.now(UTC)
        user.password_hash = hash_password(new_password)
        db.commit()

    def _build_auth_response(self, user: User) -> AuthResponse:
        access_token, expires_in = create_access_token(str(user.id))
        return AuthResponse(access_token=access_token, expires_in=expires_in, user=user)

    def _invalid_otp_error(self) -> AppError:
        return AppError(
            code="INVALID_OTP",
            message="OTP is invalid or expired.",
            status_code=status.HTTP_400_BAD_REQUEST,
            field="otp",
        )
