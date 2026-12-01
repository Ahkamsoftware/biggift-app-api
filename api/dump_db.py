import asyncio
import sys
import os

# Add project root to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select
from app.core.db import AsyncSessionLocal
from app.orders.models import OrderItem, Order

async def debug_db():
    async with AsyncSessionLocal() as db:
        print("--- ALL ORDERS ---")
        res = await db.execute(select(Order))
        orders = res.scalars().all()
        for o in orders:
            print(f"Order ID: {o.id}, User ID: {o.user_id}, Status: {o.status}")
            
        print("\n--- ALL ORDER ITEMS ---")
        res = await db.execute(select(OrderItem))
        items = res.scalars().all()
        for i in items:
            print(f"Item ID: {i.id}, Order ID: {i.order_id}, Product ID: {i.product_id}, Name: {i.product_name}")

if __name__ == "__main__":
    asyncio.run(debug_db())
