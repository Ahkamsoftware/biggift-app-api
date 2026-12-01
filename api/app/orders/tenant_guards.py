"""
Order Tenant Guards

Tenant-safe query filters for order isolation.
Prevents cross-vendor data leakage.
"""

from typing import Optional
from sqlalchemy import Select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from app.orders.models import Order
from app.users.enums import UserType
from app.core.exceptions import TenantIsolationViolation


class OrderTenantGuard:
    """
    Enforces tenant isolation for order queries.

    Rules:
    - NORMAL_USER: Can only see their own orders (vendor_id = NULL)
    - VENDOR_EMPLOYEE: Can only see their own orders (vendor_id = their vendor)
    - VENDOR_ADMIN: Can see all orders from their vendor
    - ADMIN: Can see all orders
    """

    @staticmethod
    def apply_filter(
        query: Select,
        user_id: int,
        user_type: UserType,
        vendor_id: Optional[int] = None,
    ) -> Select:
        """
        Apply tenant isolation filter to order query.

        Args:
            query: Base SQLAlchemy query
            user_id: Current user ID
            user_type: User type
            vendor_id: Vendor ID (for vendor users)

        Returns:
            Filtered query
        """
        if user_type == UserType.ADMIN:
            # Admin can see all orders
            return query

        elif user_type == UserType.VENDOR_ADMIN:
            # Vendor admin can see all orders from their vendor
            if not vendor_id:
                raise TenantIsolationViolation("Vendor admin must have vendor_id")
            return query.where(Order.vendor_id == vendor_id)

        elif user_type == UserType.VENDOR_EMPLOYEE:
            # Vendor employee can only see their own orders
            if not vendor_id:
                raise TenantIsolationViolation("Vendor employee must have vendor_id")
            return query.where(
                and_(
                    Order.user_id == user_id,
                    Order.vendor_id == vendor_id,
                )
            )

        elif user_type == UserType.NORMAL_USER:
            # Normal user can only see their own orders
            return query.where(
                and_(
                    Order.user_id == user_id,
                    Order.vendor_id.is_(None),
                )
            )

        else:
            raise TenantIsolationViolation(f"Unknown user type: {user_type}")

    @staticmethod
    def can_access_order(
        order: Order,
        user_id: int,
        user_type: UserType,
        vendor_id: Optional[int] = None,
    ) -> bool:
        """
        Check if user can access specific order.

        Returns:
            True if access allowed
        """
        if user_type == UserType.ADMIN:
            return True

        elif user_type == UserType.VENDOR_ADMIN:
            return order.vendor_id == vendor_id

        elif user_type == UserType.VENDOR_EMPLOYEE:
            return order.user_id == user_id and order.vendor_id == vendor_id

        elif user_type == UserType.NORMAL_USER:
            return order.user_id == user_id and order.vendor_id is None

        return False

    @staticmethod
    def validate_order_access(
        order: Order,
        user_id: int,
        user_type: UserType,
        vendor_id: Optional[int] = None,
    ) -> None:
        """
        Validate order access and raise exception if denied.

        Raises:
            TenantIsolationViolation: If access denied
        """
        if not OrderTenantGuard.can_access_order(order, user_id, user_type, vendor_id):
            raise TenantIsolationViolation(
                f"User {user_id} cannot access order {order.id}"
            )
