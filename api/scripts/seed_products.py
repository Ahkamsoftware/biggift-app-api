"""
Seed script to populate database with sample products.

Creates:
- 5 Normal User Products (Platform products, vendor_id = NULL)
- 5 Brand Store Products (Vendor products, vendor_id = 1)

All products have complete wizard steps:
- Step 1: Basic details with variants (colors & sizes)
- Step 2: Description & specifications
- Step 3: Media (placeholder URLs)
- Step 4: Branding areas

Run: python scripts/seed_products.py
"""

import asyncio
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from decimal import Decimal

from app.core.db import AsyncSessionLocal
from app.users.models import User  # Late imports for SQLAlchemy mapper resolution
from app.profiles.models import AdminProfile  # Import for User->AdminProfile relationship
from app.vendors.models import Vendor  # Import for Vendor queries
from app.products.models import (
    Product,
    ProductVariant,
    ProductStock,
    ProductSpecs,
    Category,
    Subcategory,
)
from app.customizations.models import BrandingArea
from app.products.enums import ProductStatus, VisibilityType
from app.products.utils import generate_sku, slugify, generate_variant_sku


# Sample product data
NORMAL_PRODUCTS = [
    {
        "name": "Corporate T-Shirt",
        "description": "Premium quality cotton t-shirt perfect for corporate events and team building activities. Comfortable fit with excellent print quality.",
        "base_price": Decimal("299.00"),
        "subcategory_name": "T-Shirts",
        "colors": ["Black", "White", "Navy Blue"],
        "sizes": ["S", "M", "L", "XL", "XXL"],
        "stock_per_variant": 100,
        "specifications": {
            "Material": "100% Cotton",
            "GSM": "180",
            "Fit": "Regular",
            "Neck Type": "Round Neck",
            "Sleeve": "Half Sleeve",
            "Care": "Machine Washable",
        },
        "branding_areas": ["Front Chest", "Back", "Sleeve"],
        "thumbnail": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400",
    },
    {
        "name": "Promotional Mug",
        "description": "Ceramic coffee mug with premium finish. Ideal for corporate gifting and promotional campaigns. Microwave and dishwasher safe.",
        "base_price": Decimal("149.00"),
        "subcategory_name": "Mugs",
        "colors": ["White", "Black", "Red"],
        "sizes": ["350ml", "500ml"],
        "stock_per_variant": 200,
        "specifications": {
            "Material": "Ceramic",
            "Capacity": "350ml / 500ml",
            "Print Area": "8cm x 8cm",
            "Dishwasher Safe": "Yes",
            "Microwave Safe": "Yes",
        },
        "branding_areas": ["Front", "Back", "Handle"],
        "thumbnail": "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400",
    },
    {
        "name": "Laptop Backpack",
        "description": "Durable laptop backpack with multiple compartments. Water-resistant material with padded laptop sleeve. Perfect for corporate gifts.",
        "base_price": Decimal("899.00"),
        "subcategory_name": "Bags",
        "colors": ["Black", "Grey", "Navy Blue"],
        "sizes": ["15 inch", "17 inch"],
        "stock_per_variant": 50,
        "specifications": {
            "Material": "Polyester",
            "Laptop Compartment": "Padded",
            "Water Resistant": "Yes",
            "Capacity": "25 Liters",
            "Warranty": "1 Year",
        },
        "branding_areas": ["Front Panel", "Side Pocket", "Strap"],
        "thumbnail": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400",
    },
    {
        "name": "Metal Pen Set",
        "description": "Premium metal pen set with elegant finish. Comes in gift box. Perfect for executive gifting and corporate events.",
        "base_price": Decimal("499.00"),
        "subcategory_name": "Pens",
        "colors": ["Silver", "Gold", "Black"],
        "sizes": ["Single", "Set of 2"],
        "stock_per_variant": 150,
        "specifications": {
            "Material": "Stainless Steel",
            "Ink Type": "Gel",
            "Refillable": "Yes",
            "Gift Box": "Included",
            "Engraving": "Available",
        },
        "branding_areas": ["Barrel", "Clip", "Cap"],
        "thumbnail": "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=400",
    },
    {
        "name": "Wireless Mouse",
        "description": "Ergonomic wireless mouse with 2.4GHz connectivity. Silent click technology. Long battery life. Ideal for corporate gifting.",
        "base_price": Decimal("599.00"),
        "subcategory_name": "Electronics",
        "colors": ["Black", "White", "Grey"],
        "sizes": ["Standard"],
        "stock_per_variant": 75,
        "specifications": {
            "Connectivity": "2.4GHz Wireless",
            "DPI": "1600",
            "Battery Life": "12 Months",
            "Silent Click": "Yes",
            "Compatibility": "Windows, Mac, Linux",
        },
        "branding_areas": ["Top Surface", "Side Panel"],
        "thumbnail": "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400",
    },
]

BRAND_STORE_PRODUCTS = [
    {
        "name": "Premium Polo Shirt",
        "description": "High-quality polo shirt with brand embroidery. Perfect for corporate uniforms and team wear. Breathable fabric with moisture-wicking technology.",
        "base_price": Decimal("699.00"),
        "subcategory_name": "T-Shirts",
        "colors": ["Navy Blue", "Maroon", "Forest Green"],
        "sizes": ["S", "M", "L", "XL", "XXL"],
        "stock_per_variant": 80,
        "specifications": {
            "Material": "Cotton Pique",
            "GSM": "220",
            "Fit": "Slim Fit",
            "Collar": "Ribbed Collar",
            "Moisture Wicking": "Yes",
            "Anti-Pilling": "Yes",
        },
        "branding_areas": ["Left Chest", "Back Yoke", "Sleeve"],
        "thumbnail": "https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400",
    },
    {
        "name": "Executive Diary 2024",
        "description": "Premium leather-bound executive diary with gold embossing. Includes monthly planner, notes section, and contact pages. Perfect for corporate gifting.",
        "base_price": Decimal("799.00"),
        "subcategory_name": "Stationery",
        "colors": ["Brown", "Black", "Tan"],
        "sizes": ["A5", "A4"],
        "stock_per_variant": 120,
        "specifications": {
            "Cover": "Genuine Leather",
            "Pages": "200 GSM",
            "Binding": "Thread Sewn",
            "Ribbon Marker": "Yes",
            "Elastic Closure": "Yes",
        },
        "branding_areas": ["Front Cover", "Back Cover", "Spine"],
        "thumbnail": "https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=400",
    },
    {
        "name": "Stainless Steel Water Bottle",
        "description": "Vacuum insulated stainless steel bottle. Keeps drinks hot for 12 hours, cold for 24 hours. Leak-proof design. Perfect for corporate wellness programs.",
        "base_price": Decimal("899.00"),
        "subcategory_name": "Drinkware",
        "colors": ["Silver", "Black", "Blue"],
        "sizes": ["500ml", "750ml", "1000ml"],
        "stock_per_variant": 100,
        "specifications": {
            "Material": "304 Stainless Steel",
            "Insulation": "Double Wall Vacuum",
            "Hot Retention": "12 Hours",
            "Cold Retention": "24 Hours",
            "BPA Free": "Yes",
        },
        "branding_areas": ["Body", "Cap", "Base"],
        "thumbnail": "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400",
    },
    {
        "name": "Bluetooth Speaker",
        "description": "Portable Bluetooth speaker with premium sound quality. Water-resistant design. 10-hour battery life. Perfect for corporate events and gifting.",
        "base_price": Decimal("1499.00"),
        "subcategory_name": "Electronics",
        "colors": ["Black", "Red", "Blue"],
        "sizes": ["Compact", "Standard"],
        "stock_per_variant": 60,
        "specifications": {
            "Bluetooth": "5.0",
            "Battery": "10 Hours",
            "Water Resistant": "IPX5",
            "Output": "10W",
            "Microphone": "Built-in",
        },
        "branding_areas": ["Front Grille", "Top Panel"],
        "thumbnail": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400",
    },
    {
        "name": "Canvas Tote Bag",
        "description": "Eco-friendly canvas tote bag with reinforced handles. Spacious and durable. Perfect for corporate events, trade shows, and promotional campaigns.",
        "base_price": Decimal("349.00"),
        "subcategory_name": "Bags",
        "colors": ["Natural", "Black", "Navy Blue"],
        "sizes": ["Medium", "Large"],
        "stock_per_variant": 200,
        "specifications": {
            "Material": "100% Cotton Canvas",
            "GSM": "300",
            "Handle": "Reinforced",
            "Eco-Friendly": "Yes",
            "Washable": "Yes",
        },
        "branding_areas": ["Front", "Back", "Side Gusset"],
        "thumbnail": "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=400",
    },
]


async def get_or_create_category_subcategory(
    db: AsyncSession, subcategory_name: str
) -> Subcategory:
    """Get or create category and subcategory."""
    from sqlalchemy import select

    # Map subcategories to categories
    category_mapping = {
        "T-Shirts": "Apparel",
        "Mugs": "Drinkware",
        "Bags": "Accessories",
        "Pens": "Stationery",
        "Electronics": "Electronics",
        "Stationery": "Stationery",
        "Drinkware": "Drinkware",
    }

    category_name = category_mapping.get(subcategory_name, "General")

    # Get or create category
    result = await db.execute(select(Category).where(Category.name == category_name))
    category = result.scalar_one_or_none()

    if not category:
        category = Category(
            name=category_name,
            slug=slugify(category_name),
            description=f"{category_name} products",
            display_order=0,
            is_active=True,
        )
        db.add(category)
        await db.flush()

    # Get or create subcategory
    result = await db.execute(
        select(Subcategory).where(Subcategory.name == subcategory_name)
    )
    subcategory = result.scalar_one_or_none()

    if not subcategory:
        subcategory = Subcategory(
            category_id=category.id,
            name=subcategory_name,
            slug=slugify(subcategory_name),
            description=f"{subcategory_name} products",
            display_order=0,
            is_active=True,
        )
        db.add(subcategory)
        await db.flush()

    return subcategory


async def create_product(
    db: AsyncSession, product_data: dict, vendor_id: int = None
) -> Product:
    """Create a product with all wizard steps complete."""

    # Get subcategory
    subcategory = await get_or_create_category_subcategory(
        db, product_data["subcategory_name"]
    )

    # Generate SKU and slug
    sku = await generate_sku(db, vendor_id)
    slug = slugify(product_data["name"])

    # Ensure unique slug
    from app.products.utils import ensure_unique_slug

    slug = await ensure_unique_slug(db, slug)

    # Create product
    product = Product(
        subcategory_id=subcategory.id,
        name=product_data["name"],
        sku=sku,
        slug=slug,
        description=product_data["description"],
        base_price=product_data["base_price"],
        tax_rate=Decimal("18.00"),
        status=ProductStatus.PUBLISHED,
        visibility=VisibilityType.PUBLIC,
        is_customizable=True,
        thumbnail_url=product_data["thumbnail"],
        meta_title=product_data["name"],
        meta_description=product_data["description"][:160],
        wizard_completeness={
            "step_1": True,
            "step_2": True,
            "step_3": True,
            "step_4": True,
        },
    )

    db.add(product)
    await db.flush()

    # Create curation if vendor_id is present
    if vendor_id:
        from app.vendors.models import VendorCuration
        curation = VendorCuration(
            vendor_id=vendor_id,
            product_id=product.id,
            created_by_id=1,  # System/Admin user
        )
        db.add(curation)
        await db.flush()

    # Create variants (color x size combinations)
    for color in product_data["colors"]:
        for size in product_data["sizes"]:
            variant_sku = generate_variant_sku(sku, {"color": color, "size": size})

            variant = ProductVariant(
                product_id=product.id,
                sku=variant_sku,
                name=f"{size} / {color}",
                price_offset=Decimal("0.00"),
                attributes={"color": color, "size": size},
            )
            db.add(variant)
            await db.flush()

            # Create stock for variant
            stock = ProductStock(
                variant_id=variant.id,
                quantity=product_data["stock_per_variant"],
                low_stock_threshold=10,
                is_managed=True,
            )
            db.add(stock)

    # Create specifications (Step 2)
    specs = ProductSpecs(
        product_id=product.id,
        specifications=product_data["specifications"],
    )
    db.add(specs)

    # Create branding areas (Step 4)
    from app.customizations.enums import ContentType, PriceImpactType

    for area_name in product_data["branding_areas"]:
        branding_area = BrandingArea(
            product_id=product.id,
            area_identifier=slugify(area_name),
            area_display_name=area_name,
            area_description=f"Branding area: {area_name}",
            allowed_content_type=ContentType.LOGO,  # Default to LOGO
            price_impact_type=PriceImpactType.FREE,  # No additional cost
            price_impact_value=Decimal("0.00"),
            max_width_cm=Decimal("10.00"),
            max_height_cm=Decimal("10.00"),
            allowed_file_formats=["PNG", "SVG", "JPG"],
            max_file_size_mb=5,
            min_resolution_dpi=300,
            is_active=True,
        )
        db.add(branding_area)

    await db.flush()
    return product


async def seed_products():
    """Main seeding function."""
    async with AsyncSessionLocal() as db:
        try:
            print("🌱 Starting product seeding...")
            print("=" * 60)

            # Check if vendor exists, create if not
            from sqlalchemy import select

            result = await db.execute(select(Vendor).where(Vendor.id == 1))
            vendor = result.scalar_one_or_none()

            vendor_id = None  # For brand store products
            if not vendor:
                print(
                    "\n⚠️  Vendor ID 1 not found. Creating brand store products as platform products instead..."
                )
                vendor_id = None
            else:
                vendor_id = 1
                print(f"\n✅ Found vendor: {vendor.company_name} (ID: {vendor.id})")

            # Create Normal User Products (Platform products)
            print("\n📦 Creating Normal User Products (Platform)...")
            print("-" * 60)

            for idx, product_data in enumerate(NORMAL_PRODUCTS, 1):
                product = await create_product(db, product_data, vendor_id=None)
                print(
                    f"✅ [{idx}/5] Created: {product.name} (SKU: {product.sku}, Slug: {product.slug})"
                )

            # Create Brand Store Products (Vendor products or Platform if no vendor)
            if vendor_id:
                print(f"\n🏪 Creating Brand Store Products (Vendor ID: {vendor_id})...")
            else:
                print("\n🏪 Creating Brand Store Products (as Platform products)...")
            print("-" * 60)

            for idx, product_data in enumerate(BRAND_STORE_PRODUCTS, 1):
                product = await create_product(db, product_data, vendor_id=vendor_id)
                print(
                    f"✅ [{idx}/5] Created: {product.name} (SKU: {product.sku}, Slug: {product.slug})"
                )

            # Commit all changes
            await db.commit()

            print("\n" + "=" * 60)
            print("✨ Seeding completed successfully!")
            print("\nSummary:")
            print(f"  • Normal User Products: 5")
            print(f"  • Brand Store Products: 5")
            print(f"  • Total Products: 10")
            print(f"  • All products have complete wizard steps (1-4)")
            print(f"  • All products are PUBLISHED and PUBLIC")
            print("\n" + "=" * 60)

        except Exception as e:
            await db.rollback()
            print(f"\n❌ Error during seeding: {str(e)}")
            import traceback

            traceback.print_exc()
            raise


if __name__ == "__main__":
    print("\n" + "=" * 60)
    print("🎯 Product Seeding Script")
    print("=" * 60)
    asyncio.run(seed_products())
