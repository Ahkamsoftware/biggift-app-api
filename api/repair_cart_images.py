import asyncio
import sys
import os

# Add project root to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from app.core.db import AsyncSessionLocal
from app.orders.models import OrderItem
from app.products.models import Product, ProductImage

async def repair_cart_images():
    print("Starting cart image repair...")
    async with AsyncSessionLocal() as db:
        # Find order items with placeholder or null thumbnails
        result = await db.execute(
            select(OrderItem)
            .where(
                (OrderItem.product_thumbnail_url == None) | 
                (OrderItem.product_thumbnail_url == "/static/images/default-product.png")
            )
            .options(selectinload(OrderItem.product).selectinload(Product.images))
        )
        items = result.scalars().all()
        
        if not items:
            print("No items found needing repair.")
            return

        print(f"Found {len(items)} items to check.")
        updated_count = 0
        
        for item in items:
            if not item.product:
                continue
                
            # Logic: product.thumbnail_url > first product image > keep as is
            new_url = item.product.thumbnail_url
            if not new_url and item.product.images:
                # Sort by display_order
                sorted_images = sorted(item.product.images, key=lambda x: x.display_order if x.display_order is not None else 0)
                new_url = sorted_images[0].image_url
            
            if new_url and new_url != item.product_thumbnail_url:
                print(f"Updating Item ID {item.id} ({item.product_name}): {item.product_thumbnail_url} -> {new_url}")
                item.product_thumbnail_url = new_url
                updated_count += 1
        
        if updated_count > 0:
            await db.commit()
            print(f"Successfully updated {updated_count} items.")
        else:
            print("No updates needed.")

if __name__ == "__main__":
    asyncio.run(repair_cart_images())
