from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from microservices.catalog_service.models.product import ProductModel, WishlistItemModel
from microservices.catalog_service.schemas.catalog import (
    CategoryResponse,
    ProductCreateRequest,
    ProductResponse,
    WishlistResponse,
    WishlistToggleResponse,
)
from shared.events import ProductStockChangedEvent, get_event_bus

SEED_CATEGORIES = [
    CategoryResponse(id="all", name="All Products", icon="✨"),
    CategoryResponse(id="electronics", name="Electronics", icon="🎧"),
    CategoryResponse(id="fashion", name="Fashion & Apparel", icon="👗"),
    CategoryResponse(id="home", name="Home & Living", icon="🛋️"),
    CategoryResponse(id="accessories", name="Watches & Accessories", icon="⌚"),
    CategoryResponse(id="wellness", name="Beauty & Wellness", icon="🌿"),
]

SEED_PRODUCTS = [
    {
        "id": "prod-1",
        "name": "AeroPulse Wireless Noise-Cancelling Headphones",
        "category": "electronics",
        "price": 199.99,
        "original_price": 279.99,
        "rating": 4.9,
        "reviews_count": 1420,
        "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
        "additional_images": [
            "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80",
        ],
        "tag": "Bestseller",
        "in_stock": True,
        "stock_count": 14,
        "description": "Immersive spatial audio, custom 45mm dynamic drivers, and 40-hour ultra-long battery life with rapid USB-C charging. Engineered with hybrid active noise cancellation.",
        "features": [
            "Industry-leading 45dB Active Noise Cancellation with Transparency Mode",
            "Custom 45mm Titanium Dynamic Drivers with ultra-low THD (<0.1%)",
            "40-hour battery life (ANC on) or 60 hours with ANC turned off",
            "Bluetooth 5.3 with multipoint pairing for seamless dual-device switching",
            "Memory foam leatherette ear cushions for all-day cloud comfort",
        ],
        "specs": {
            "Frequency Response": "10Hz – 40,000Hz (Hi-Res Certified)",
            "Battery Life": "Up to 40 Hours with ANC",
            "Charging Time": "10 min quick charge gives 5 hours playtime",
            "Weight": "254 grams",
            "Connectivity": "Bluetooth 5.3, 3.5mm AUX, USB-C Audio",
            "Warranty": "2-Year Manufacturer Replacement",
        },
        "colors": [
            {"name": "Midnight Black", "hex": "#1e293b"},
            {"name": "Silver Platinum", "hex": "#cbd5e1"},
            {"name": "Champagne Rose", "hex": "#e2b3a3"},
        ],
    },
    {
        "id": "prod-2",
        "name": "Chronos Minimalist Sapphire Wristwatch",
        "category": "accessories",
        "price": 149.00,
        "original_price": 220.00,
        "rating": 4.8,
        "reviews_count": 865,
        "image": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
        "additional_images": [
            "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80",
        ],
        "tag": "Sale -32%",
        "in_stock": True,
        "stock_count": 8,
        "description": "Crafted with scratch-resistant sapphire crystal glass, Japanese quartz movement, and premium Italian leather strap for understated elegance.",
        "features": [
            "316L Surgical Grade Stainless Steel case with matte brushed finish",
            "Scratch-proof synthetic sapphire crystal with anti-reflective coating",
            "5 ATM water resistance (up to 50 meters splash and rain proof)",
            "Hand-stitched genuine Italian full-grain leather interchangeable strap",
        ],
        "specs": {
            "Case Diameter": "40 mm",
            "Case Thickness": "7.2 mm ultra-slim profile",
            "Movement": "Miyota Japanese Quartz 3-Hand",
            "Strap Width": "20 mm quick-release pins",
            "Water Resistance": "50 meters / 5 ATM",
        },
        "colors": [
            {"name": "Silver & Cognac", "hex": "#8d5b4c"},
            {"name": "All Matte Black", "hex": "#18181b"},
            {"name": "Rose Gold & Navy", "hex": "#1e3a8a"},
        ],
    },
    {
        "id": "prod-3",
        "name": "Lumina Studio Smart Ambient Desk Lamp",
        "category": "home",
        "price": 89.50,
        "original_price": 119.00,
        "rating": 4.7,
        "reviews_count": 540,
        "image": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
        "tag": "Popular",
        "in_stock": True,
        "stock_count": 19,
        "description": "Stepless dimming, 16 million colors, voice-activated controls, and circadian rhythm lighting optimization for modern workspaces.",
        "features": [
            "Circadian auto-adjust mode synchronizes color temperature with daylight",
            "Flicker-free eye-care diffuser certified for reduced blue light fatigue",
            "Smart home compatible with Apple HomeKit, Google Assistant & Alexa",
            "Integrated 15W Qi wireless fast charging base for smartphones",
        ],
        "specs": {
            "Max Lumens": "1,200 lm",
            "Color Temp": "2200K – 6500K Tunable White + Full RGB",
            "Wireless Charging": "15W Fast Charge Qi Certified",
            "Materials": "Anodized Aircraft Aluminum & Frosted Glass",
        },
        "colors": [
            {"name": "Space Gray", "hex": "#475569"},
            {"name": "Chalk White", "hex": "#f8fafc"},
        ],
    },
    {
        "id": "prod-4",
        "name": "Nomad Classic Merino Wool Knit Sweater",
        "category": "fashion",
        "price": 115.00,
        "original_price": 160.00,
        "rating": 4.9,
        "reviews_count": 712,
        "image": "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80",
        "tag": "New Season",
        "in_stock": True,
        "stock_count": 12,
        "description": "100% sustainably sourced extra-fine merino wool with ribbed cuffs and timeless tailored cut. Odor-resistant and naturally thermoregulating.",
        "features": [
            "19.5 micron superfine Australian Merino Wool for zero itchiness",
            "Natural temperature regulation keeps you warm in winter and cool in spring",
            "Reinforced double-knit cuffs and hem for long-lasting shape retention",
            "Certified non-mulesed wool with OEKO-TEX eco-friendly dyes",
        ],
        "specs": {
            "Material": "100% Extra-fine Merino Wool",
            "Fit": "Tailored Regular Fit",
            "Care": "Machine washable on gentle wool cycle or hand wash",
            "Origin": "Sustainably Knitted in Portugal",
        },
        "colors": [
            {"name": "Oatmeal Heather", "hex": "#d6c7b2"},
            {"name": "Forest Moss", "hex": "#2d4a3e"},
            {"name": "Charcoal Navy", "hex": "#1f2937"},
        ],
    },
    {
        "id": "prod-5",
        "name": "Zenith Pro 4K Ultra-Portable Action Camera",
        "category": "electronics",
        "price": 249.99,
        "original_price": 329.99,
        "rating": 4.8,
        "reviews_count": 1180,
        "image": "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80",
        "tag": "Staff Pick",
        "in_stock": True,
        "stock_count": 6,
        "description": "Hyper-smooth 6-axis stabilization, waterproof to 30m, dual preview screens, and ultra-wide cinematic lens for adventurers.",
        "features": [
            "4K 60FPS and 1080P 240FPS ultra slow-motion video recording",
            "RockSteady 3.0 gyro stabilization for buttery smooth sports footage",
            "Dual touchscreens (front vlog screen + rear 2.3” retina touch display)",
            "Waterproof up to 10m barebody and 30m with included dive casing",
        ],
        "specs": {
            "Sensor": "1/1.3” CMOS Sensor 48 Megapixels",
            "Lens": "155° f/2.8 Ultra-Wide FOV",
            "Battery": "1770 mAh (up to 160 mins continuous recording)",
            "Storage": "MicroSD up to 512GB (V30 recommended)",
        },
        "colors": [{"name": "Stealth Black", "hex": "#18181b"}],
    },
    {
        "id": "prod-6",
        "name": "AromaBotanica Organic Essential Oil Diffuser",
        "category": "wellness",
        "price": 49.95,
        "original_price": 69.95,
        "rating": 4.6,
        "reviews_count": 420,
        "image": "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80",
        "tag": "Eco-Friendly",
        "in_stock": True,
        "stock_count": 22,
        "description": "Whisper-quiet ultrasonic mist technology encased in handcrafted natural ceramic with soft mood glow and auto-shutoff safety.",
        "features": [
            "2.4 MHz ultrasonic vibration preserves essential oil therapeutic properties",
            "Handcrafted natural ceramic dome with subtle organic grain texture",
            "Whisper-quiet operation (<20dB) suitable for bedroom & meditation",
            "Waterless auto-shutoff mechanism prevents overheating",
        ],
        "specs": {
            "Tank Capacity": "250 ml (up to 10 hours continuous mist)",
            "Coverage Area": "Up to 300 sq. ft.",
            "Timer Modes": "1h / 3h / 6h / Continuous",
            "Lighting": "Warm white breathing LED light",
        },
        "colors": [
            {"name": "Terracotta Clay", "hex": "#b45309"},
            {"name": "Pure White Ceramic", "hex": "#f8fafc"},
        ],
    },
    {
        "id": "prod-7",
        "name": "UrbanVoyage Water-Resistant Commuter Backpack",
        "category": "accessories",
        "price": 98.00,
        "original_price": 135.00,
        "rating": 4.9,
        "reviews_count": 934,
        "image": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
        "tag": "Trending",
        "in_stock": True,
        "stock_count": 15,
        "description": "Cordura weather-shield fabric, dedicated 16” padded laptop compartment, luggage pass-through strap and hidden anti-theft pocket.",
        "features": [
            "Ballistic 840D Cordura Nylon with waterproof YKK AquaGuard zippers",
            "Shock-absorbing suspended sleeve fits up to 16” MacBook Pro / laptops",
            "Ergonomic padded EVA foam back panel with airflow cooling channels",
            "Concealed RFID-blocking passport and wallet pocket against the back",
        ],
        "specs": {
            "Capacity": "22 Liters",
            "Dimensions": "46 x 30 x 16 cm (18 x 12 x 6.3 in)",
            "Weight": "890 grams",
            "Laptop Compartment": "Up to 16.2 inch laptop + 11 inch tablet sleeve",
        },
        "colors": [
            {"name": "Obsidian Black", "hex": "#0f172a"},
            {"name": "Army Olive", "hex": "#3f4e3c"},
            {"name": "Slate Gray", "hex": "#64748b"},
        ],
    },
    {
        "id": "prod-8",
        "name": "Botanical Velvet Hydra-Radiance Face Serum",
        "category": "wellness",
        "price": 54.00,
        "original_price": 72.00,
        "rating": 4.9,
        "reviews_count": 1650,
        "image": "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80",
        "tag": "Bestseller",
        "in_stock": True,
        "stock_count": 30,
        "description": "Enriched with cold-pressed rosehip seed extract, hyaluronic acid peptides, and vitamin C for radiant, deeply hydrated skin.",
        "features": [
            "Multi-molecular weight hyaluronic acid hydrates across all skin layers",
            "15% stabilized Vitamin C (THD Ascorbate) brightens hyperpigmentation",
            "Cold-pressed botanical seed oils strengthen the natural lipid barrier",
            "100% Vegan, cruelty-free, paraben-free, and dermatologically tested",
        ],
        "specs": {
            "Volume": "50 ml / 1.7 fl. oz.",
            "Skin Type": "All skin types, including sensitive skin",
            "Usage": "Apply 3-4 drops morning and night before moisturizers",
            "Packaging": "UV-protective amber glass dropper bottle",
        },
        "colors": [{"name": "Golden Glow", "hex": "#f59e0b"}],
    },
]


class CatalogService:
    """Business logic for product catalog, inventory stock, and user wishlists."""

    @staticmethod
    async def seed_catalog(db: AsyncSession) -> None:
        for item in SEED_PRODUCTS:
            existing = await db.scalar(select(ProductModel).where(ProductModel.id == item["id"]))
            if existing is None:
                db.add(ProductModel(**item))
        await db.flush()

        # Seed default wishlist for demo customer matching frontend
        for prod_id in ("prod-2", "prod-7"):
            existing_wish = await db.scalar(
                select(WishlistItemModel).where(
                    WishlistItemModel.user_id == "user-default-1",
                    WishlistItemModel.product_id == prod_id,
                )
            )
            if existing_wish is None:
                db.add(WishlistItemModel(user_id="user-default-1", product_id=prod_id))
        await db.commit()

    @staticmethod
    def list_categories() -> list[CategoryResponse]:
        return SEED_CATEGORIES

    @staticmethod
    async def list_products(
        db: AsyncSession,
        category: str | None = None,
        search: str | None = None,
        sort_by: str = "featured",
    ) -> list[ProductResponse]:
        query = select(ProductModel)
        if category and category != "all":
            query = query.where(ProductModel.category == category)

        result = await db.scalars(query)
        products = list(result.all())

        if search and search.strip():
            term = search.strip().lower()
            products = [
                p
                for p in products
                if term in p.name.lower() or term in p.category.lower() or term in p.description.lower()
            ]

        if sort_by == "price-asc":
            products.sort(key=lambda p: p.price)
        elif sort_by == "price-desc":
            products.sort(key=lambda p: p.price, reverse=True)
        elif sort_by == "rating":
            products.sort(key=lambda p: p.rating, reverse=True)

        return [ProductResponse.model_validate(p) for p in products]

    @staticmethod
    async def get_product(db: AsyncSession, product_id: str) -> ProductResponse:
        product = await db.scalar(select(ProductModel).where(ProductModel.id == product_id))
        if product is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
        return ProductResponse.model_validate(product)

    @staticmethod
    async def create_product(db: AsyncSession, payload: ProductCreateRequest) -> ProductResponse:
        product = ProductModel(
            name=payload.name.strip(),
            category=payload.category.strip().lower(),
            price=payload.price,
            original_price=payload.original_price or round(payload.price * 1.25, 2),
            rating=5.0,
            reviews_count=1,
            image=payload.image,
            additional_images=payload.additional_images,
            tag=payload.tag,
            in_stock=payload.stock_count > 0,
            stock_count=payload.stock_count,
            description=payload.description.strip(),
            features=payload.features,
            specs=payload.specs,
            colors=[c.model_dump() for c in payload.colors] if payload.colors else None,
        )
        db.add(product)
        await db.commit()
        await db.refresh(product)
        return ProductResponse.model_validate(product)

    @staticmethod
    async def update_stock(db: AsyncSession, product_id: str, stock_count: int) -> ProductResponse:
        product = await db.scalar(select(ProductModel).where(ProductModel.id == product_id))
        if product is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

        product.stock_count = stock_count
        product.in_stock = stock_count > 0
        await db.commit()
        await db.refresh(product)

        # Future RabbitMQ scope: publish `catalog.stock_changed` event
        await get_event_bus().publish(
            "catalog.stock_changed",
            ProductStockChangedEvent(
                product_id=product.id,
                new_stock_count=product.stock_count,
                in_stock=product.in_stock,
            ),
        )
        return ProductResponse.model_validate(product)

    @staticmethod
    async def get_wishlist(db: AsyncSession, user_id: str) -> WishlistResponse:
        rows = (
            await db.scalars(
                select(WishlistItemModel)
                .where(WishlistItemModel.user_id == user_id)
                .order_by(WishlistItemModel.created_at.desc())
            )
        ).all()
        product_ids = [r.product_id for r in rows]
        products: list[ProductResponse] = []
        if product_ids:
            prod_rows = (
                await db.scalars(select(ProductModel).where(ProductModel.id.in_(product_ids)))
            ).all()
            prod_map = {p.id: ProductResponse.model_validate(p) for p in prod_rows}
            products = [prod_map[pid] for pid in product_ids if pid in prod_map]
        return WishlistResponse(user_id=user_id, product_ids=product_ids, products=products)

    @staticmethod
    async def toggle_wishlist(db: AsyncSession, user_id: str, product_id: str) -> WishlistToggleResponse:
        product = await db.scalar(select(ProductModel).where(ProductModel.id == product_id))
        if product is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

        existing = await db.scalar(
            select(WishlistItemModel).where(
                WishlistItemModel.user_id == user_id,
                WishlistItemModel.product_id == product_id,
            )
        )
        if existing is not None:
            await db.delete(existing)
            await db.commit()
            return WishlistToggleResponse(
                product_id=product_id, wishlisted=False, message="Removed from wishlist"
            )

        db.add(WishlistItemModel(user_id=user_id, product_id=product_id))
        await db.commit()
        return WishlistToggleResponse(
            product_id=product_id, wishlisted=True, message="Added to wishlist"
        )
