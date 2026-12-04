from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from microservices.catalog_service.database import get_db
from microservices.catalog_service.middleware import CurrentUser, get_current_user, require_admin
from microservices.catalog_service.schemas import (
    CategoryResponse,
    ProductCreateRequest,
    ProductResponse,
    ProductUpdateStockRequest,
    WishlistResponse,
    WishlistToggleResponse,
)
from microservices.catalog_service.services import CatalogService

router = APIRouter(tags=["Catalog & Wishlist"])


@router.get("/api/products/categories", response_model=list[CategoryResponse])
async def get_categories() -> list[CategoryResponse]:
    """List all storefront product categories."""
    return CatalogService.list_categories()


@router.get("/api/products", response_model=list[ProductResponse])
async def list_products(
    db: Annotated[AsyncSession, Depends(get_db)],
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    sort_by: str = Query(default="featured"),
) -> list[ProductResponse]:
    """List products with optional category filter, search query, and sorting."""
    return await CatalogService.list_products(db, category=category, search=search, sort_by=sort_by)


@router.get("/api/products/{product_id}", response_model=ProductResponse)
async def get_product_detail(
    product_id: str,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ProductResponse:
    """Get full details, specs, features, and colors for a specific product."""
    return await CatalogService.get_product(db, product_id)


@router.post("/api/products", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
async def create_product(
    payload: ProductCreateRequest,
    _admin: Annotated[CurrentUser, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ProductResponse:
    """Admin-only protected route: publish a new product to the catalog."""
    return await CatalogService.create_product(db, payload)


@router.patch("/api/products/{product_id}/stock", response_model=ProductResponse)
async def update_product_stock(
    product_id: str,
    payload: ProductUpdateStockRequest,
    _admin: Annotated[CurrentUser, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ProductResponse:
    """Admin-only protected route: update stock count for a product."""
    return await CatalogService.update_stock(db, product_id, payload.stock_count)


@router.get("/api/wishlist", response_model=WishlistResponse)
async def get_my_wishlist(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> WishlistResponse:
    """Protected route: return the authenticated user's saved wishlist items."""
    return await CatalogService.get_wishlist(db, current_user.id)


@router.post("/api/wishlist/{product_id}/toggle", response_model=WishlistToggleResponse)
async def toggle_wishlist_item(
    product_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> WishlistToggleResponse:
    """Protected route: add or remove a product from the authenticated user's wishlist."""
    return await CatalogService.toggle_wishlist(db, current_user.id, product_id)
