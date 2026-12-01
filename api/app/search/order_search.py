"""
Order Search Service

Provides search and filtering for orders with strict tenant scoping.
- Employees see only their own orders
- Vendors see only orders they're fulfilling
- Admins can bypass with explicit audit
"""

import logging
from typing import List, Optional, Tuple
from sqlalchemy.ext.asyncio import AsyncSession

from app.search.models import SearchableEntity
from app.search.filter_schemas import FilterRequest, FilterMetadata
from app.search.query_builder import TenantAwareQueryBuilder
from app.orders.models import Order
from app.core.tenant_context import TenantContext
from app.core.exceptions import ValidationError

logger = logging.getLogger(__name__)


class OrderSearchService:
    """Search service for orders with strict tenant scoping"""

    def __init__(
        self,
        db: AsyncSession,
        user_id: int,
        tenant_context: Optional[TenantContext] = None,
        is_admin_bypass: bool = False,
    ):
        """
        Initialize order search service.

        Args:
            db: Database session
            user_id: Current user ID
            tenant_context: Current tenant context
            is_admin_bypass: Whether admin is bypassing tenant filter
        """
        self.db = db
        self.user_id = user_id
        self.tenant_context = tenant_context
        self.is_admin_bypass = is_admin_bypass
        self.query_builder = TenantAwareQueryBuilder(
            domain=SearchableEntity.ORDERS,
            model=Order,
            tenant_context=tenant_context,
            is_admin_bypass=is_admin_bypass,
        )

    async def search(
        self,
        filter_request: FilterRequest,
    ) -> Tuple[List[Order], FilterMetadata]:
        """
        Search orders with filters.

        For non-admin users, automatically filters by user_id or vendor_id.

        Args:
            filter_request: Filter request

        Returns:
            Tuple of (orders, metadata)
        """
        logger.info(
            f"Order search: user_id={self.user_id}, "
            f"filters={len(filter_request.filters)}, "
            f"page={filter_request.pagination.page}"
        )

        # For non-admin, non-vendor users, filter by user_id
        # The query builder will handle vendor filtering automatically
        user_id_for_filter = (
            None if self.tenant_context or self.is_admin_bypass else self.user_id
        )

        # Execute query with pagination
        orders, metadata = await self.query_builder.execute_with_pagination(
            db=self.db,
            filter_request=filter_request,
            user_id=user_id_for_filter,
        )

        logger.info(
            f"Order search results: {len(orders)} items, "
            f"total={metadata.total_count}"
        )

        return orders, metadata

    async def search_by_order_number(
        self,
        order_number: str,
    ) -> Optional[Order]:
        """
        Search for a specific order by order number.

        Still respects tenant scoping.

        Args:
            order_number: Order number to search for

        Returns:
            Order if found and accessible, None otherwise
        """
        from app.search.filter_schemas import (
            FilterCriteria,
            FilterOperator,
            PaginationParams,
        )

        filter_request = FilterRequest(
            filters=[
                FilterCriteria(
                    field="order_number",
                    operator=FilterOperator.EQ,
                    value=order_number,
                )
            ],
            pagination=PaginationParams(page=1, page_size=1),
        )

        orders, _ = await self.search(filter_request)
        return orders[0] if orders else None
