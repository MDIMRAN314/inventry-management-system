from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.password_reset_otp import PasswordResetOtp
from app.models.refresh_token import RefreshToken
from app.models.user import User


class AuthRepository:
    def get_user_by_email(self, db: Session, email: str) -> User | None:
        statement = select(User).where(User.email == email.strip().lower())
        return db.scalar(statement)

    def get_user_by_id(self, db: Session, user_id: UUID) -> User | None:
        return db.get(User, user_id)

    def create_user(self, db: Session, user: User) -> User:
        db.add(user)
        db.flush()
        return user

    def create_password_reset_otp(
        self,
        db: Session,
        password_reset_otp: PasswordResetOtp,
    ) -> PasswordResetOtp:
        db.add(password_reset_otp)
        db.flush()
        return password_reset_otp

    def create_refresh_token(
        self,
        db: Session,
        refresh_token: RefreshToken,
    ) -> RefreshToken:
        db.add(refresh_token)
        db.flush()
        return refresh_token

    def get_refresh_token_by_hash(
        self,
        db: Session,
        token_hash: str,
    ) -> RefreshToken | None:
        statement = select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        return db.scalar(statement)

    def expire_active_reset_otps(self, db: Session, user_id: UUID) -> None:
        now = datetime.now(UTC)
        statement = select(PasswordResetOtp).where(
            PasswordResetOtp.user_id == user_id,
            PasswordResetOtp.consumed_at.is_(None),
            PasswordResetOtp.expires_at > now,
        )
        for otp in db.scalars(statement):
            otp.consumed_at = now

    def get_active_reset_otp(
        self,
        db: Session,
        user_id: UUID,
        otp_hash: str,
    ) -> PasswordResetOtp | None:
        now = datetime.now(UTC)
        statement = (
            select(PasswordResetOtp)
            .where(
                PasswordResetOtp.user_id == user_id,
                PasswordResetOtp.otp_hash == otp_hash,
                PasswordResetOtp.consumed_at.is_(None),
                PasswordResetOtp.expires_at > now,
            )
            .order_by(PasswordResetOtp.created_at.desc())
        )
        return db.scalars(statement).first()

    def get_latest_active_reset_otp(
        self,
        db: Session,
        user_id: UUID,
    ) -> PasswordResetOtp | None:
        now = datetime.now(UTC)
        statement = (
            select(PasswordResetOtp)
            .where(
                PasswordResetOtp.user_id == user_id,
                PasswordResetOtp.consumed_at.is_(None),
                PasswordResetOtp.expires_at > now,
            )
            .order_by(PasswordResetOtp.created_at.desc())
        )
        return db.scalars(statement).first()
