from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Centralized configuration shared across ShopSphere microservices."""

    APP_ENV: str = "development"
    JWT_SECRET_KEY: str = "shopsphere-super-secret-dev-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # Internal microservice URLs (used by API Gateway & future service-to-service calls)
    AUTH_SERVICE_URL: str = "http://127.0.0.1:8001"
    CATALOG_SERVICE_URL: str = "http://127.0.0.1:8002"
    ORDER_SERVICE_URL: str = "http://127.0.0.1:8003"
    GATEWAY_PORT: int = 8000

    # Per-service Database URLs (configured via Backend/.env)
    AUTH_DATABASE_URL: str = "sqlite+aiosqlite:///./microservices/auth_service/database/auth.db"
    CATALOG_DATABASE_URL: str = "sqlite+aiosqlite:///./microservices/catalog_service/database/catalog.db"
    ORDER_DATABASE_URL: str = "sqlite+aiosqlite:///./microservices/order_service/database/orders.db"

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Future Scope: RabbitMQ Configuration (not active yet)
    ENABLE_RABBITMQ: bool = False
    RABBITMQ_URL: str = "amqp://guest:guest@localhost:5672/"
    RABBITMQ_EXCHANGE: str = "shopsphere.events"

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @staticmethod
    def resolve_database_url(url: str) -> str:
        """Resolve relative SQLite file URLs against BACKEND_ROOT while keeping Postgres/absolute URLs intact."""
        prefix = "sqlite+aiosqlite:///./"
        if url.startswith(prefix):
            rel_path = url.removeprefix(prefix)
            return f"sqlite+aiosqlite:///{(BACKEND_ROOT / rel_path).resolve().as_posix()}"
        return url


@lru_cache
def get_settings() -> Settings:
    return Settings()
