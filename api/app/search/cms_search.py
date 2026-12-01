"""
CMS Search Service

Provides search and filtering for CMS content (banners, blogs, catalogues).
Global access for public content, admin-scoped for all content.
"""

import logging
from typing import List, Optional, Tuple
from sqlalchemy.ext.asyncio import AsyncSession

from app.search.models import SearchableEntity
from app.search.filter_schemas import FilterRequest, FilterMetadata
from app.search.query_builder import TenantAwareQueryBuilder
from app.cms.models import Content as CMSContent
from app.core.tenant_context import TenantContext

logger = logging.getLogger(__name__)


class CMSSearchService:
    """Search service for CMS content"""

    def __init__(
        self,
        db: AsyncSession,
        tenant_context: Optional[TenantContext] = None,
        is_admin_bypass: bool = False,
    ):
        """
        Initialize CMS search service.

        Args:
            db: Database session
            tenant_context: Current tenant context
            is_admin_bypass: Whether admin is bypassing tenant filter
        """
        self.db = db
        self.tenant_context = tenant_context
        self.is_admin_bypass = is_admin_bypass
        self.query_builder = TenantAwareQueryBuilder(
            domain=SearchableEntity.CMS_CONTENT,
            model=CMSContent,
            tenant_context=tenant_context,
            is_admin_bypass=is_admin_bypass,
        )

    async def search(
        self,
        filter_request: FilterRequest,
    ) -> Tuple[List[CMSContent], FilterMetadata]:
        """
        Search CMS content with filters.

        Args:
            filter_request: Filter request

        Returns:
            Tuple of (content, metadata)
        """
        logger.info(
            f"CMS search: filters={len(filter_request.filters)}, "
            f"search_query={filter_request.search_query}, "
            f"page={filter_request.pagination.page}"
        )

        # Execute query with pagination
        content, metadata = await self.query_builder.execute_with_pagination(
            db=self.db,
            filter_request=filter_request,
        )

        logger.info(
            f"CMS search results: {len(content)} items, "
            f"total={metadata.total_count}"
        )

        return content, metadata
