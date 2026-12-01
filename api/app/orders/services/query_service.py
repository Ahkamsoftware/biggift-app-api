from typing import List, Optional, Dict
from sqlalchemy import select, or_
from sqlalchemy.orm import joinedload, selectinload
from app.orders.services.base_service import BaseOrderService
from app.orders.models import Order, OrderItem, WebhookLog
from app.orders.enums import OrderStatus, DeliveryStatus, PaymentStatus
from app.core.pagination import PaginatedParams, paginate_query
from app.profiles.models import EmployeeProfile

class OrderQueryService(BaseOrderService):
    async def get_order_by_id(self, order_id: int) -> Optional[Order]:
        return await self.db.get(Order, order_id)

    async def get_order_with_items(self, order_id: int) -> Optional[Order]:
        result = await self.db.execute(
            select(Order)
            .where(Order.id == order_id)
            .options(selectinload(Order.items))
        )
        return result.scalar_one_or_none()

    async def get_order_history(self, order_id: int) -> List:
        from app.orders.models import OrderStateHistory
        res = await self.db.execute(select(OrderStateHistory).where(OrderStateHistory.order_id == order_id).order_by(OrderStateHistory.created_at.asc()))
        return list(res.scalars().all())

    async def list_orders(self, params: PaginatedParams, status_filter: Optional[str] = None) -> dict:
        query = select(Order).options(selectinload(Order.items))
        if status_filter:
            query = query.where(Order.status == OrderStatus(status_filter))
        return await paginate_query(self.db, query, Order, params, search_fields=["order_number", "shipping_city", "tracking_number"])

    async def list_user_orders(self, user_id: int, params: PaginatedParams, status_filter: Optional[str] = None) -> dict:
        query = select(Order).where(Order.user_id == user_id).options(selectinload(Order.items))
        if status_filter:
            query = query.where(Order.status == OrderStatus(status_filter))
        return await paginate_query(self.db, query, Order, params, search_fields=["order_number", "courier_name", "tracking_number"])

    async def get_webhook_logs(self, event_type: Optional[str], order_id: Optional[int], limit: int, offset: int) -> List:
        query = select(WebhookLog)
        if event_type: query = query.where(WebhookLog.event_type == event_type)
        if order_id: query = query.where(WebhookLog.order_id == order_id)
        res = await self.db.execute(query.order_by(WebhookLog.created_at.desc()).offset(offset).limit(limit))
        return list(res.scalars().all())

    async def get_orders_by_status(self, status: OrderStatus, limit: int = 50, offset: int = 0, order_by: Optional[str] = None) -> List[Order]:
        query = select(Order).where(Order.status == status)
        if order_by == "expected_delivery_date": query = query.order_by(Order.expected_delivery_date.asc())
        else: query = query.order_by(Order.created_at.asc())
        res = await self.db.execute(query.offset(offset).limit(limit))
        return list(res.scalars().all())

    async def list_vendor_orders(self, vendor_id: int, params: PaginatedParams, status: Optional[OrderStatus] = None, delivery_status: Optional[DeliveryStatus] = None, payment_status: Optional[PaymentStatus] = None) -> dict:
        query = select(Order).outerjoin(EmployeeProfile, Order.user_id == EmployeeProfile.user_id).where(Order.vendor_id == vendor_id).options(selectinload(Order.items))
        if status: query = query.where(Order.status == status)
        if delivery_status: query = query.where(Order.delivery_status == delivery_status)
        if payment_status: query = query.where(Order.payment_status == payment_status)
        if params.search:
            query = query.where(or_(Order.order_number.ilike(f"%{params.search}%"), EmployeeProfile.full_name.ilike(f"%{params.search}%"), Order.shipping_phone.ilike(f"%{params.search}%")))
        
        result_pkg = await paginate_query(db=self.db, query=query, model=Order, params=params, search_fields=[])
        orders = result_pkg["data"]
        user_ids = {order.user_id for order in orders}
        if user_ids:
            p_res = await self.db.execute(select(EmployeeProfile).where(EmployeeProfile.user_id.in_(list(user_ids))))
            profiles = {p.user_id: p for p in p_res.scalars().all()}
            for order in orders:
                profile = profiles.get(order.user_id)
                if profile:
                    order.employee_name, order.employee_department, order.employee_id_number = profile.full_name, profile.department, profile.employee_id
        return result_pkg

    async def get_vendor_order_detail(self, order_id: int, vendor_id: int) -> Optional[Order]:
        """Get detailed order view for vendor including items and employee info."""
        result = await self.db.execute(
            select(Order)
            .where(Order.id == order_id, Order.vendor_id == vendor_id)
            .options(selectinload(Order.items))
        )
        order = result.scalar_one_or_none()
        if not order:
            return None
            
        # Map employee details
        p_res = await self.db.execute(select(EmployeeProfile).where(EmployeeProfile.user_id == order.user_id))
        profile = p_res.scalar_one_or_none()
        if profile:
            order.employee_name, order.employee_department, order.employee_id_number = profile.full_name, profile.department, profile.employee_id
        return order
