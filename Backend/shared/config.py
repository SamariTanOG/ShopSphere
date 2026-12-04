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

    # Internal microservice URLs (used by API Gateway & inter-service HTTP calls)
    AUTH_SERVICE_URL: str = "http://127.0.0.1:8001"
    CATALOG_SERVICE_URL: str = "http://127.0.0.1:8002"
    ORDER_SERVICE_URL: str = "http://127.0.0.1:8003"
    PAYMENT_SERVICE_URL: str = "http://127.0.0.1:8004"
    NOTIFICATION_SERVICE_URL: str = "http://127.0.0.1:8005"
    GATEWAY_PORT: int = 8000

    # Per-service Database URLs (configured via Backend/.env)
    AUTH_DATABASE_URL: str = "sqlite+aiosqlite:///./microservices/auth_service/database/auth.db"
    CATALOG_DATABASE_URL: str = "sqlite+aiosqlite:///./microservices/catalog_service/database/catalog.db"
    ORDER_DATABASE_URL: str = "sqlite+aiosqlite:///./microservices/order_service/database/orders.db"
    PAYMENT_DATABASE_URL: str = "sqlite+aiosqlite:///./microservices/payment_service/database/payments.db"
    NOTIFICATION_DATABASE_URL: str = (
        "sqlite+aiosqlite:///./microservices/notification_service/database/notifications.db"
    )

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Payment Gateway Configuration
    PAYMENT_MODE: str = "sandbox"
    STRIPE_SECRET_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = "whsec_shopsphere_sandbox_secret"
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""

    # OpenTelemetry Distributed Tracing Configuration
    OTEL_ENABLED: bool = True
    OTEL_CONSOLE_EXPORT: bool = False
    OTEL_EXPORTER_OTLP_ENDPOINT: str = ""

    # RabbitMQ Inter-Service Event Bus Configuration
    ENABLE_RABBITMQ: bool = True
    RABBITMQ_URL: str = "amqp://guest:guest@localhost:5672/"
    RABBITMQ_EXCHANGE: str = "shopsphere.events"
    RABBITMQ_FAIL_OPEN: bool = True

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
