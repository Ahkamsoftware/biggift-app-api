"""
Product Search Service

Provides search and filtering for products with multi-tenant support.
Vendor users see their products + global catalog.
"""

import logging
from typing import List, Optional, Tuple
from sqlalchemy.ext.asyncio import AsyncSession

from app.search.models import SearchableEntity
from app.search.filter_schemas import FilterRequest, FilterMetadata
from app.search.query_builder import TenantAwareQueryBuilder
from app.products.models import Product
from app.core.tenant_context import TenantContext

logger = logging.getLogger(__name__)


class ProductSearchService:
    """Search service for products"""

    def __init__(
        self,
        db: AsyncSession,
        tenant_context: Optional[TenantContext] = None,
        is_admin_bypass: bool = False,
    ):
        """
        Initialize product search service.

        Args:
            db: Database session
            tenant_context: Current tenant context
            is_admin_bypass: Whether admin is bypassing tenant filter
        """
        self.db = db
        self.tenant_context = tenant_context
        self.is_admin_bypass = is_admin_bypass
        self.query_builder = TenantAwareQueryBuilder(
            domain=SearchableEntity.PRODUCTS,
            model=Product,
            tenant_context=tenant_context,
            is_admin_bypass=is_admin_bypass,
        )

    async def search(
        self,
        filter_request: FilterRequest,
    ) -> Tuple[List[Product], FilterMetadata]:
        """
        Search products with filters.

        Args:
            filter_request: Filter request

        Returns:
            Tuple of (products, metadata)
        """
        logger.info(
            f"Product search: filters={len(filter_request.filters)}, "
            f"search_query={filter_request.search_query}, "
            f"page={filter_request.pagination.page}"
        )

        # Execute query with pagination
        products, metadata = await self.query_builder.execute_with_pagination(
            db=self.db,
            filter_request=filter_request,
        )

        logger.info(
            f"Product search results: {len(products)} items, "
            f"total={metadata.total_count}"
        )

        return products, metadata
