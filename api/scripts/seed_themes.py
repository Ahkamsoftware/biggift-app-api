"""
Seed Script: Themes and Kits (Catalog Entities)
"""

import asyncio
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.core.db import AsyncSessionLocal
from app.users.models import User
from app.vendors.models import Vendor
from app.products.models import Product
from app.themes.models import Theme, ThemeProduct
from app.themes.enums import ThemeStatus, ThemeType, ThemeVisibility, ProductSelectionMode


async def seed_themes(db: AsyncSession):
    print("🌱 Seeding sample themes and catalog groupings...")

    # 1. Find Admin and Vendor users
    result = await db.execute(select(User).where(User.email == "admin@biggift.com"))
    admin_user = result.scalar_one_or_none()
    
    result = await db.execute(select(User).where(User.email == "vendor@acmegifts.com"))
    vendor_user = result.scalar_one_or_none()
    
    result = await db.execute(select(Vendor).where(Vendor.company_name == "Acme Gifts Corporation"))
    acme_vendor = result.scalar_one_or_none()

    if not admin_user:
        print("❌ Admin user not found. Please run seed_profiles first.")
        return

    # 2. Get some products to feature
    result = await db.execute(select(Product).limit(10))
    products = result.scalars().all()
    if not products:
        print("❌ No products found. Please run seed_products first.")
        return

    # 3. Create a Platform Theme (visible to everyone)
    print("   Creating PLATFORM theme: 'Welcome Kits'...")
    result = await db.execute(select(Theme).where(Theme.slug == "welcome-kits-platform"))
    welcome_theme = result.scalar_one_or_none()
    
    if not welcome_theme:
        welcome_theme = Theme(
            theme_type=ThemeType.PLATFORM,
            created_by_user_id=admin_user.id,
            title="Essential Welcome Kits",
            description="Our hand-picked selection of essential gifts for new employees.",
            slug="welcome-kits-platform",
            status=ThemeStatus.PUBLISHED,
            visibility=ThemeVisibility.PUBLIC,
            selection_mode=ProductSelectionMode.MANUAL,
            is_featured=True,
            display_order=1,
            published_at=func.now()
        )
        db.add(welcome_theme)
        await db.flush()
        
        # Add products to the theme
        for i, product in enumerate(products[:3]):
            tp = ThemeProduct(
                theme_id=welcome_theme.id,
                product_id=product.id,
                display_order=i,
                added_by_user_id=admin_user.id
            )
            db.add(tp)
        print(f"   ✅ Created PLATFORM Theme: {welcome_theme.title} with 3 products.")
    else:
        print(f"   ⚠️  PLATFORM Theme already exists: {welcome_theme.title}")

    # 4. Create a Vendor-Specific Theme (Acme only)
    if acme_vendor and vendor_user:
        print(f"   Creating VENDOR theme for {acme_vendor.company_name}: 'Acme Anniversary Specials'...")
        result = await db.execute(select(Theme).where(Theme.slug == "acme-anniversary-specials"))
        acme_theme = result.scalar_one_or_none()
        
        if not acme_theme:
            acme_theme = Theme(
                theme_type=ThemeType.VENDOR,
                vendor_id=acme_vendor.id,
                created_by_user_id=vendor_user.id,
                title="Acme Anniversary Specials",
                description="Special commemorative gifts for Acme employees.",
                slug="acme-anniversary-specials",
                status=ThemeStatus.PUBLISHED,
                visibility=ThemeVisibility.VENDOR_ONLY,
                selection_mode=ProductSelectionMode.MANUAL,
                display_order=1,
                published_at=func.now()
            )
            db.add(acme_theme)
            await db.flush()
            
            # Add products (reuse some for demo)
            for i, product in enumerate(products[3:6]):
                tp = ThemeProduct(
                    theme_id=acme_theme.id,
                    product_id=product.id,
                    display_order=i,
                    added_by_user_id=vendor_user.id
                )
                db.add(tp)
            print(f"   ✅ Created VENDOR Theme: {acme_theme.title} for {acme_vendor.company_name}.")
        else:
            print(f"   ⚠️  VENDOR Theme already exists: {acme_theme.title}")

    await db.commit()
    print("\n✨ Theme seeding completed successfully!")


async def main():
    async with AsyncSessionLocal() as db:
        try:
            await seed_themes(db)
        except Exception as e:
            print(f"❌ Error during theme seeding: {e}")
            await db.rollback()
            raise


if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
