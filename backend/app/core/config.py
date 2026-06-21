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
    password_reset_otp_expire_minutes: int = 10
    password_reset_otp_attempt_limit: int = 5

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

        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
