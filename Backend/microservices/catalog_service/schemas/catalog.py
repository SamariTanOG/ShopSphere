from pydantic import BaseModel, ConfigDict, Field


class ProductColorSchema(BaseModel):
    name: str
    hex: str


class CategoryResponse(BaseModel):
    id: str
    name: str
    icon: str


class ProductCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    category: str = Field(min_length=2, max_length=64)
    price: float = Field(gt=0)
    original_price: float | None = Field(default=None, gt=0)
    image: str
    additional_images: list[str] | None = None
    tag: str | None = "New Arrival"
    stock_count: int = Field(default=10, ge=0)
    description: str = Field(min_length=3)
    features: list[str] | None = None
    specs: dict[str, str] | None = None
    colors: list[ProductColorSchema] | None = None


class ProductUpdateStockRequest(BaseModel):
    stock_count: int = Field(ge=0)


class ProductResponse(BaseModel):
    id: str
    name: str
    category: str
    price: float
    original_price: float | None = None
    rating: float
    reviews_count: int
    image: str
    additional_images: list[str] | None = None
    tag: str | None = None
    in_stock: bool
    stock_count: int
    description: str
    features: list[str] | None = None
    specs: dict[str, str] | None = None
    colors: list[ProductColorSchema] | None = None

    model_config = ConfigDict(from_attributes=True)


class WishlistResponse(BaseModel):
    user_id: str
    product_ids: list[str]
    products: list[ProductResponse]


class WishlistToggleResponse(BaseModel):
    product_id: str
    wishlisted: bool
    message: str
