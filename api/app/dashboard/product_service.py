from typing import List, Optional
from sqlalchemy import select, func, desc
from sqlalchemy.ext.asyncio import AsyncSession
from decimal import Decimal

from app.orders.models import Order, OrderItem
from app.products.models import Product
from app.orders.enums import PaymentStatus
from app.dashboard.schemas import TopProduct


class ProductService:
    @staticmethod
    async def get_top_products(
        db: AsyncSession,
        vendor_id: Optional[int] = None,
        limit: int = 5
    ) -> List[TopProduct]:
        # Query for top products by revenue from PAID orders
        query = (
            select(
                Product.id,
                Product.name,
                Product.sku,
                func.count(OrderItem.id).label("total_orders"),
                func.sum(OrderItem.total_price).label("revenue")
            )
            .join(OrderItem, Product.id == OrderItem.product_id)
            .join(Order, OrderItem.order_id == Order.id)
            .where(Order.payment_status == PaymentStatus.CAPTURED)
            .group_by(Product.id, Product.name, Product.sku)
            .order_by(desc("revenue"))
            .limit(limit)
        )
        
        if vendor_id:
            query = query.where(Order.vendor_id == vendor_id)
            
        result = await db.execute(query)
        rows = result.all()
        
        top_products = []
        for i, row in enumerate(rows):
            top_products.append(TopProduct(
                id=row.id,
                name=row.name,
                sku=row.sku,
                total_orders=row.total_orders,
                revenue=row.revenue or Decimal(0),
                display_revenue=f"₹{float(row.revenue or 0):,.2f}",
                rank=i + 1
            ))
            
        return top_products
