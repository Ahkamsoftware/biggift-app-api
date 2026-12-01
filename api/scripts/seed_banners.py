"""
Seed Script: Banners for Homepage and Sidebars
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
from app.cms.models import Content
from app.cms.enums import ContentStatus, ContentType


async def seed_banners(db: AsyncSession):
    print("🌱 Seeding banners for the platform...")

    # 1. Find Admin user
    result = await db.execute(select(User).where(User.email == "admin@biggift.com"))
    admin_user = result.scalar_one_or_none()
    if not admin_user:
        print("❌ Admin user not found. Please run seed_profiles first.")
        return

    banner_items = [
        {
            "content_type": ContentType.BANNER,
            "title": "Welcome Banner",
            "slug": "home-hero-welcome",
            "content": "<h1>Welcome to BigGift</h1><p>The ultimate corporate gifting experience.</p>",
            "excerpt": "Experience the new way of corporate gifting.",
            "status": ContentStatus.PUBLISHED,
            "extra_metadata": {"layout": "hero", "button_text": "Shop Now", "button_link": "/catalog"}
        },
        {
            "content_type": ContentType.BANNER,
            "title": "Spring Collection",
            "slug": "sidebar-spring-collection",
            "content": "<p>Discover our fresh spring picks!</p>",
            "excerpt": "Spring into gifting.",
            "status": ContentStatus.PUBLISHED,
            "extra_metadata": {"layout": "sidebar", "button_text": "View All", "button_link": "/catalog?season=spring"}
        }
    ]

    for item in banner_items:
        print(f"   Creating Banner: '{item['title']}'...")
        result = await db.execute(select(Content).where(Content.slug == item['slug']))
        existing = result.scalar_one_or_none()
        
        if not existing:
            content = Content(
                **item,
                created_by=admin_user.id,
                published_at=func.now()
            )
            db.add(content)
            print(f"   ✅ Created: {item['title']} (Layout: {item['extra_metadata']['layout']})")
        else:
            print(f"   ⚠️  Banner already exists: {item['title']}")

    await db.commit()
    print("\n✨ Banner seeding completed successfully!")


async def main():
    async with AsyncSessionLocal() as db:
        try:
            await seed_banners(db)
        except Exception as e:
            print(f"❌ Error during banner seeding: {e}")
            await db.rollback()
            raise


if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
