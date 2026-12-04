from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from shared.config import get_settings

settings = get_settings()
DATABASE_URL = settings.resolve_database_url(settings.AUTH_DATABASE_URL)

engine = create_async_engine(DATABASE_URL, echo=False, future=True)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    """Base declarative class for Auth Service ORM models."""


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async database session for request-scoped operations."""
    async with AsyncSessionLocal() as session:
        yield session


async def init_db() -> None:
    """Create tables and seed default customer and admin demo accounts."""
    from microservices.auth_service.models.user import UserModel  # noqa: F401
    from microservices.auth_service.services.auth_service import AuthService

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        await AuthService.seed_default_users(session)
