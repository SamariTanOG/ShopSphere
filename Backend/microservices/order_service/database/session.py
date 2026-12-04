from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from shared.config import get_settings

settings = get_settings()
DATABASE_URL = settings.resolve_database_url(settings.ORDER_DATABASE_URL)

engine = create_async_engine(DATABASE_URL, echo=False, future=True)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    """Base declarative class for Order Service ORM models."""


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async database session for request-scoped operations."""
    async with AsyncSessionLocal() as session:
        yield session


async def init_db() -> None:
    """Create order & cart tables, migrate new payment columns if needed, and seed sample orders."""
    from sqlalchemy import text
    from microservices.order_service.models.order import CartItemModel, OrderItemModel, OrderModel  # noqa: F401
    from microservices.order_service.services.order_service import OrderService

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        cols_res = await conn.execute(text("PRAGMA table_info(orders)"))
        existing_cols = {row[1] for row in cols_res.fetchall()}
        if "payment_transaction_id" not in existing_cols:
            await conn.execute(text("ALTER TABLE orders ADD COLUMN payment_transaction_id VARCHAR(64)"))
        if "payment_status" not in existing_cols:
            await conn.execute(
                text("ALTER TABLE orders ADD COLUMN payment_status VARCHAR(32) NOT NULL DEFAULT 'succeeded'")
            )

    async with AsyncSessionLocal() as session:
        await OrderService.seed_orders(session)
