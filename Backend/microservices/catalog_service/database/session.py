from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from shared.config import get_settings

settings = get_settings()
DATABASE_URL = settings.resolve_database_url(settings.CATALOG_DATABASE_URL)

engine = create_async_engine(DATABASE_URL, echo=False, future=True)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    """Base declarative class for Catalog Service ORM models."""


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async database session for request-scoped operations."""
    async with AsyncSessionLocal() as session:
        yield session


async def init_db() -> None:
    """Create catalog tables and seed initial products and demo wishlist."""
    from microservices.catalog_service.models.product import ProductModel, WishlistItemModel  # noqa: F401
    from microservices.catalog_service.services.catalog_service import CatalogService

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        await CatalogService.seed_catalog(session)
