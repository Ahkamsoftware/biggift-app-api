"""
Seed Script: CMS Content (Pages, Blogs, etc.)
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
from app.cms.models import Content, ContentVersion
from app.cms.enums import ContentStatus, ContentType


async def seed_cms_content(db: AsyncSession):
    print("🌱 Seeding CMS content (Pages and Blogs)...")

    # 1. Find Admin user
    result = await db.execute(select(User).where(User.email == "admin@biggift.com"))
    admin_user = result.scalar_one_or_none()
    if not admin_user:
        print("❌ Admin user not found. Please run seed_profiles first.")
        return

    cms_items = [
        {
            "content_type": ContentType.STATIC_PAGE,
            "title": "About BigGift",
            "slug": "about-us",
            "content": "<h1>About BigGift</h1><p>We are the world's leading corporate gifting platform.</p>",
            "excerpt": "Learn more about our mission and vision.",
            "status": ContentStatus.PUBLISHED,
        },
        {
            "content_type": ContentType.STATIC_PAGE,
            "title": "Privacy Policy",
            "slug": "privacy-policy",
            "content": "<h1>Privacy Policy</h1><p>Your data is safe with us.</p>",
            "excerpt": "How we handle your data.",
            "status": ContentStatus.PUBLISHED,
        },
        {
            "content_type": ContentType.BLOG,
            "title": "Top 10 Gifting Trends of 2024",
            "slug": "top-10-gifting-trends-2024",
            "content": "<article><h2>The Future of Gifting</h2><p>Sustainability and personalization are key...</p></article>",
            "excerpt": "Discover what's hot in corporate gifting this year.",
            "status": ContentStatus.PUBLISHED,
        }
    ]

    for item in cms_items:
        print(f"   Creating {item['content_type']}: '{item['title']}'...")
        result = await db.execute(select(Content).where(Content.slug == item['slug']))
        existing = result.scalar_one_or_none()
        
        if not existing:
            content = Content(
                **item,
                created_by=admin_user.id,
                published_at=func.now()
            )
            db.add(content)
            await db.flush()
            
            # Create a version snapshot
            version = ContentVersion(
                content_id=content.id,
                version=1,
                snapshot_data=item,
                published_by=admin_user.id,
                published_at=func.now()
            )
            db.add(version)
            print(f"   ✅ Created: {item['title']}")
        else:
            print(f"   ⚠️  Content already exists: {item['title']}")

    await db.commit()
    print("\n✨ CMS content seeding completed successfully!")


async def main():
    async with AsyncSessionLocal() as db:
        try:
            await seed_cms_content(db)
        except Exception as e:
            print(f"❌ Error during CMS seeding: {e}")
            await db.rollback()
            raise


if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
