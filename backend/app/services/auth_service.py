from datetime import UTC, datetime, timedelta
from uuid import UUID

from fastapi import status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.security import (
    create_access_token,
    create_refresh_token,
    generate_otp,
    hash_refresh_token,
    hash_otp,
    hash_password,
    verify_otp,
    verify_password,
)
from app.models.password_reset_otp import PasswordResetOtp
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.repositories.auth_repository import AuthRepository
from app.services.email_service import EmailService
from app.schemas.auth import AuthResponse, LoginRequest, UserCreate


class AuthService:
    def __init__(
        self,
        repository: AuthRepository | None = None,
        email_service: EmailService | None = None,
    ) -> None:
        self.repository = repository or AuthRepository()
        self.email_service = email_service or EmailService()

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

        return self._build_auth_response(db, created_user)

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

        return self._build_auth_response(db, user)

    def refresh_session(self, db: Session, refresh_token: str | None) -> AuthResponse:
        if not refresh_token:
            raise self._authentication_error()

        stored_token = self.repository.get_refresh_token_by_hash(
            db,
            hash_refresh_token(refresh_token),
        )
        now = datetime.now(UTC)
        if (
            not stored_token
            or stored_token.revoked_at is not None
            or self._as_utc(stored_token.expires_at) <= now
            or not stored_token.user
            or not stored_token.user.is_active
        ):
            raise self._authentication_error()

        stored_token.revoked_at = now
        return self._build_auth_response(db, stored_token.user)

    def logout(self, db: Session, refresh_token: str | None) -> None:
        if not refresh_token:
            return

        stored_token = self.repository.get_refresh_token_by_hash(
            db,
            hash_refresh_token(refresh_token),
        )
        if stored_token and stored_token.revoked_at is None:
            stored_token.revoked_at = datetime.now(UTC)
            db.commit()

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
        self.email_service.send_password_reset_otp(
            recipient_email=user.email,
            recipient_name=user.full_name,
            otp=otp,
            expires_in_minutes=settings.password_reset_otp_expire_minutes,
        )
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

        otp_record = self.repository.get_latest_active_reset_otp(db, user.id)
        if not otp_record:
            raise self._invalid_otp_error()

        settings = get_settings()
        if otp_record.attempts >= settings.password_reset_otp_attempt_limit:
            raise AppError(
                code="OTP_ATTEMPT_LIMIT_EXCEEDED",
                message="Too many invalid attempts. Request a new OTP.",
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        if not verify_otp(user.email, otp, otp_record.otp_hash):
            otp_record.attempts += 1
            if otp_record.attempts >= settings.password_reset_otp_attempt_limit:
                otp_record.consumed_at = datetime.now(UTC)
            db.commit()
            raise self._invalid_otp_error()

        otp_record.consumed_at = datetime.now(UTC)
        user.password_hash = hash_password(new_password)
        db.commit()

    def _build_auth_response(self, db: Session, user: User) -> AuthResponse:
        access_token, expires_in = create_access_token(str(user.id))
        raw_refresh_token, token_hash, refresh_expires_at = create_refresh_token()
        self.repository.create_refresh_token(
            db,
            RefreshToken(
                user_id=user.id,
                token_hash=token_hash,
                expires_at=refresh_expires_at,
            ),
        )
        db.commit()
        return AuthResponse(
            access_token=access_token,
            expires_in=expires_in,
            refresh_token=raw_refresh_token,
            user=user,
        )

    def _authentication_error(self) -> AppError:
        return AppError(
            code="UNAUTHORIZED",
            message="Authentication is required.",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    def _invalid_otp_error(self) -> AppError:
        return AppError(
            code="INVALID_OTP",
            message="OTP is invalid or expired.",
            status_code=status.HTTP_400_BAD_REQUEST,
            field="otp",
        )

    def _as_utc(self, value: datetime) -> datetime:
        if value.tzinfo is None:
            return value.replace(tzinfo=UTC)
        return value.astimezone(UTC)
