import asyncio
import sys
import os

# Add project root to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select
from app.core.db import AsyncSessionLocal
from app.orders.models import OrderItem, Order

async def inspect():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(Order).where(Order.id == 6))
        order = res.scalar_one_or_none()
        print(f"Order 6: {order}")
        
        res = await db.execute(select(OrderItem).where(OrderItem.order_id == 6))
        items = res.scalars().all()
        print(f"Items in order 6: {len(items)}")
        for item in items:
            print(f" - ID: {item.id}, Product: {item.product_name}, ProductID: {item.product_id}")

if __name__ == "__main__":
    asyncio.run(inspect())
