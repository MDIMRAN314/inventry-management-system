from functools import lru_cache

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Inventory Order Management API"
    app_env: str = "local"
    database_url: str = "sqlite+pysqlite:///./inventory_local.db"
    backend_cors_origins: str = Field(
        default="http://localhost:5173,http://localhost:3000"
    )
    trusted_hosts: str = "localhost,127.0.0.1,0.0.0.0,backend,testserver"
    enable_api_docs: bool | None = None
    low_stock_threshold: int = 5
    auth_secret_key: str = "change-me-in-production"
    access_token_expire_minutes: int = 120
    refresh_token_expire_days: int = 14
    refresh_token_cookie_name: str = "inventory_refresh_token"
    refresh_token_cookie_secure: bool | None = None
    refresh_token_cookie_samesite: str | None = None
    password_reset_otp_expire_minutes: int = 10
    password_reset_otp_attempt_limit: int = 5
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""
    smtp_from_name: str = "Inventory"
    smtp_use_tls: bool = True
    smtp_use_ssl: bool = False
    smtp_timeout_seconds: int = 10

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def cors_origins(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.backend_cors_origins.split(",")
            if origin.strip()
        ]

    @property
    def trusted_host_list(self) -> list[str]:
        return [
            host.strip()
            for host in self.trusted_hosts.split(",")
            if host.strip()
        ]

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def api_docs_enabled(self) -> bool:
        if self.enable_api_docs is not None:
            return self.enable_api_docs
        return not self.is_production

    @property
    def effective_refresh_cookie_secure(self) -> bool:
        if self.refresh_token_cookie_secure is not None:
            return self.refresh_token_cookie_secure
        return self.is_production

    @property
    def effective_refresh_cookie_samesite(self) -> str:
        if self.refresh_token_cookie_samesite:
            return self.refresh_token_cookie_samesite.lower()
        return "none" if self.is_production else "lax"

    @property
    def smtp_enabled(self) -> bool:
        return bool(self.smtp_host.strip() and self.smtp_from_email.strip())

    @model_validator(mode="after")
    def validate_production_settings(self) -> "Settings":
        if not self.is_production:
            return self

        if (
            not self.database_url
            or self.database_url.startswith("sqlite")
            or "<" in self.database_url
            or ">" in self.database_url
        ):
            raise ValueError("DATABASE_URL must be a real PostgreSQL URL in production.")

        if (
            self.auth_secret_key == "change-me-in-production"
            or "<" in self.auth_secret_key
            or ">" in self.auth_secret_key
            or len(self.auth_secret_key) < 32
        ):
            raise ValueError(
                "AUTH_SECRET_KEY must be a real secret with at least 32 characters in production."
            )

        if "*" in self.cors_origins:
            raise ValueError("BACKEND_CORS_ORIGINS cannot contain '*' in production.")

        if "*" in self.trusted_host_list:
            raise ValueError("TRUSTED_HOSTS cannot contain '*' in production.")

        if self.effective_refresh_cookie_samesite not in {"lax", "strict", "none"}:
            raise ValueError(
                "REFRESH_TOKEN_COOKIE_SAMESITE must be one of lax, strict, or none."
            )

        if (
            self.effective_refresh_cookie_samesite == "none"
            and not self.effective_refresh_cookie_secure
        ):
            raise ValueError(
                "REFRESH_TOKEN_COOKIE_SECURE must be true when SameSite=None."
            )

        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
