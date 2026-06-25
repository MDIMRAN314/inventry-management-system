from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.core.config import get_settings
from app.models.user import User
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    MessageResponse,
    PasswordResetConfirm,
    PasswordResetRequest,
    PasswordResetRequestResponse,
    UserCreate,
    UserResponse,
)
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])
service = AuthService()


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def signup(
    payload: UserCreate,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    auth_response = service.register(db, payload)
    _set_refresh_cookie(response, auth_response.refresh_token)
    return auth_response


@router.post("/login", response_model=AuthResponse)
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    auth_response = service.login(db, payload)
    _set_refresh_cookie(response, auth_response.refresh_token)
    return auth_response


@router.post("/refresh", response_model=AuthResponse)
def refresh(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    refresh_token = request.cookies.get(get_settings().refresh_token_cookie_name)
    auth_response = service.refresh_session(db, refresh_token)
    _set_refresh_cookie(response, auth_response.refresh_token)
    return auth_response


@router.post("/logout", response_model=MessageResponse)
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> MessageResponse:
    refresh_token = request.cookies.get(get_settings().refresh_token_cookie_name)
    service.logout(db, refresh_token)
    _clear_refresh_cookie(response)
    return MessageResponse(message="Signed out successfully.")


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@router.post("/password-reset/request", response_model=PasswordResetRequestResponse)
def request_password_reset(
    payload: PasswordResetRequest,
    db: Session = Depends(get_db),
) -> PasswordResetRequestResponse:
    otp = service.request_password_reset(db, payload.email)
    response = PasswordResetRequestResponse(
        message="If the email exists, an OTP has been sent."
    )

    if get_settings().app_env.lower() in {"local", "development", "test"}:
        response.dev_otp = otp

    return response


@router.post("/password-reset/confirm", response_model=MessageResponse)
def confirm_password_reset(
    payload: PasswordResetConfirm,
    db: Session = Depends(get_db),
) -> MessageResponse:
    service.confirm_password_reset(
        db,
        payload.email,
        payload.otp,
        payload.new_password,
    )
    return MessageResponse(message="Password updated successfully.")


def _set_refresh_cookie(response: Response, refresh_token: str | None) -> None:
    if not refresh_token:
        return

    settings = get_settings()
    response.set_cookie(
        key=settings.refresh_token_cookie_name,
        value=refresh_token,
        max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
        path="/api/v1/auth",
        secure=settings.effective_refresh_cookie_secure,
        httponly=True,
        samesite=settings.effective_refresh_cookie_samesite,
    )


def _clear_refresh_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=settings.refresh_token_cookie_name,
        path="/api/v1/auth",
        secure=settings.effective_refresh_cookie_secure,
        httponly=True,
        samesite=settings.effective_refresh_cookie_samesite,
    )
