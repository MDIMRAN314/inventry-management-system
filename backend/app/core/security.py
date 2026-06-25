import base64
import hashlib
import hmac
import json
import secrets
from datetime import UTC, datetime, timedelta
from typing import Any

from app.core.config import get_settings

PASSWORD_ITERATIONS = 210_000


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PASSWORD_ITERATIONS,
    )
    return (
        f"pbkdf2_sha256${PASSWORD_ITERATIONS}$"
        f"{base64.urlsafe_b64encode(salt).decode()}$"
        f"{base64.urlsafe_b64encode(digest).decode()}"
    )


def verify_password(password: str, password_hash: str) -> bool:
    try:
        algorithm, iterations, salt_value, digest_value = password_hash.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False

        salt = base64.urlsafe_b64decode(salt_value.encode())
        expected_digest = base64.urlsafe_b64decode(digest_value.encode())
        actual_digest = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt,
            int(iterations),
        )
        return hmac.compare_digest(actual_digest, expected_digest)
    except (ValueError, TypeError):
        return False


def generate_otp(length: int = 6) -> str:
    return "".join(str(secrets.randbelow(10)) for _ in range(length))


def hash_otp(email: str, otp: str) -> str:
    secret = get_settings().auth_secret_key.encode("utf-8")
    message = f"{email.strip().lower()}:{otp}".encode("utf-8")
    return hmac.new(secret, message, hashlib.sha256).hexdigest()


def verify_otp(email: str, otp: str, otp_hash: str) -> bool:
    return hmac.compare_digest(hash_otp(email, otp), otp_hash)


def create_access_token(subject: str) -> tuple[str, int]:
    settings = get_settings()
    expires_at = datetime.now(UTC) + timedelta(
        minutes=settings.access_token_expire_minutes
    )
    issued_at = int(datetime.now(UTC).timestamp())
    payload = {
        "sub": subject,
        "typ": "access",
        "iat": issued_at,
        "exp": int(expires_at.timestamp()),
    }
    token = _encode_jwt(payload)
    return token, settings.access_token_expire_minutes * 60


def decode_access_token(token: str) -> dict[str, Any] | None:
    payload = _decode_jwt(token)
    if not payload:
        return None

    if payload.get("typ") != "access":
        return None

    expires_at = payload.get("exp")
    if not isinstance(expires_at, int) or expires_at < int(datetime.now(UTC).timestamp()):
        return None

    return payload


def create_refresh_token() -> tuple[str, str, datetime]:
    settings = get_settings()
    raw_token = secrets.token_urlsafe(48)
    expires_at = datetime.now(UTC) + timedelta(days=settings.refresh_token_expire_days)
    return raw_token, hash_refresh_token(raw_token), expires_at


def hash_refresh_token(refresh_token: str) -> str:
    secret = get_settings().auth_secret_key.encode("utf-8")
    return hmac.new(secret, refresh_token.encode("utf-8"), hashlib.sha256).hexdigest()


def _encode_jwt(payload: dict[str, Any]) -> str:
    header = _base64url_encode(
        json.dumps(
            {"alg": "HS256", "typ": "JWT"},
            separators=(",", ":"),
            sort_keys=True,
        ).encode("utf-8")
    )
    body = _base64url_encode(
        json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    )
    signature = _sign_jwt(f"{header}.{body}")
    return f"{header}.{body}.{signature}"


def _decode_jwt(token: str) -> dict[str, Any] | None:
    try:
        header, body, signature = token.split(".", 2)
    except ValueError:
        return None

    if not hmac.compare_digest(_sign_jwt(f"{header}.{body}"), signature):
        return None

    try:
        header_data = json.loads(_base64url_decode(header).decode("utf-8"))
        if header_data.get("alg") != "HS256" or header_data.get("typ") != "JWT":
            return None
        return json.loads(_base64url_decode(body).decode("utf-8"))
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def _sign_jwt(value: str) -> str:
    secret = get_settings().auth_secret_key.encode("utf-8")
    digest = hmac.new(secret, value.encode("utf-8"), hashlib.sha256).digest()
    return _base64url_encode(digest)


def _base64url_encode(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).decode("utf-8").rstrip("=")


def _base64url_decode(value: str) -> bytes:
    padding = "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode(f"{value}{padding}".encode("utf-8"))
