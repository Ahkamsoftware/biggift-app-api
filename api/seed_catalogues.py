import asyncio
import os
import sys
from datetime import datetime

# Add the app directory to sys.path so we can import app modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.db import async_session
from app.catalogue.schemas import CatalogueCreate
from app.catalogue.enums import CatalogueStatus
from app.catalogue.service import CatalogueService

async def seed_catalogues():
    dummy_data = [
        {
            "title": "Premium Corporate Gifting 2026",
            "slug": "premium-corporate-gifting-2026",
            "description": "<p>Discover the finest corporate gifts tailored for executives and VIP clients. This catalogue features high-end tech, luxury leather goods, and custom awards.</p>",
            "product_count": 45,
            "price_range": "₹5,000 - ₹50,000",
            "pages": 24,
            "status": CatalogueStatus.PUBLISHED,
            "is_featured": True,
            "meta_description": "Exclusive corporate gifts for executives.",
            "category_id": 1,
            "theme_ids": []
        },
        {
            "title": "Diwali Special Assortments",
            "slug": "diwali-special-assortments",
            "description": "<p>Celebrate the festival of lights with our curated Diwali hampers. From traditional sweets to modern gadgets.</p>",
            "product_count": 120,
            "price_range": "₹500 - ₹10,000",
            "pages": 36,
            "status": CatalogueStatus.PUBLISHED,
            "is_featured": True,
            "meta_description": "Best Diwali gifts for employees and clients.",
            "category_id": 1,
            "theme_ids": []
        },
        {
            "title": "Employee Onboarding Kits",
            "slug": "employee-onboarding-kits",
            "description": "<p>Welcome new hires with our comprehensive onboarding kits. Includes apparel, drinkware, and tech accessories.</p>",
            "product_count": 30,
            "price_range": "₹1,500 - ₹5,000",
            "pages": 12,
            "status": CatalogueStatus.PUBLISHED,
            "is_featured": False,
            "meta_description": "Welcome kits for new employees.",
            "category_id": 1,
            "theme_ids": []
        },
        {
            "title": "Eco-Friendly Swag",
            "slug": "eco-friendly-swag",
            "description": "<p>Sustainable gifting options made from recycled and biodegradable materials.</p>",
            "product_count": 65,
            "price_range": "₹200 - ₹3,000",
            "pages": 18,
            "status": CatalogueStatus.DRAFT,
            "is_featured": False,
            "meta_description": "Sustainable and eco-friendly corporate gifts.",
            "category_id": 1,
            "theme_ids": []
        },
        {
            "title": "Annual Awards & Recognition",
            "slug": "annual-awards-recognition",
            "description": "<p>Trophies, plaques, and custom awards to celebrate your top performers.</p>",
            "product_count": 50,
            "price_range": "₹1,000 - ₹15,000",
            "pages": 20,
            "status": CatalogueStatus.PUBLISHED,
            "is_featured": False,
            "meta_description": "Custom awards for employee recognition.",
            "category_id": 1,
            "theme_ids": []
        }
    ]

    async with async_session() as db:
        print("Starting catalogue seeding...")
        for data in dummy_data:
            try:
                # Check if it exists
                existing = await CatalogueService.get_catalogue_by_slug(db, data["slug"])
                if existing:
                    print(f"Catalogue '{data['slug']}' already exists, skipping...")
                    continue
                    
                schema = CatalogueCreate(**data)
                await CatalogueService.create_catalogue(db, schema)
                print(f"Created: {data['title']}")
            except Exception as e:
                print(f"Failed to create {data['title']}: {str(e)}")
        
        print("Seeding complete!")

if __name__ == "__main__":
    asyncio.run(seed_catalogues())
