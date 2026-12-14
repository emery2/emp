from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        env_prefix="EMP_",
        extra="ignore",
    )

    env: str = "development"
    debug: bool = True
    api_prefix: str = "/api/v1"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    database_url: str = (
        "postgresql+asyncpg://emp:emp@localhost:5432/emp"
    )

    redis_url: str = "redis://localhost:6379/0"
    celery_broker_url: str = "redis://localhost:6379/1"
    celery_result_backend: str = "redis://localhost:6379/2"

    jwt_secret: str = "change-me-phase0-dev-only-use-long-random"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    s3_endpoint_url: str = "http://localhost:9000"
    s3_access_key: str = "empminio"
    s3_secret_key: str = "empminio-secret"
    s3_bucket: str = "emp-documents"
    s3_region: str = "us-east-1"

    app_name: str = Field(default="EMP API")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
