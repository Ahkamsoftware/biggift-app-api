"""
User Search Service

Provides search and filtering for users and employees.
Admin-only access, tenant-scoped for vendor employees.
"""

import logging
from typing import List, Optional, Tuple
from sqlalchemy.ext.asyncio import AsyncSession

from app.search.models import SearchableEntity
from app.search.filter_schemas import FilterRequest, FilterMetadata
from app.search.query_builder import TenantAwareQueryBuilder
from app.users.models import User
from app.core.tenant_context import TenantContext

logger = logging.getLogger(__name__)


class UserSearchService:
    """Search service for users and employees"""

    def __init__(
        self,
        db: AsyncSession,
        tenant_context: Optional[TenantContext] = None,
        is_admin_bypass: bool = False,
    ):
        """
        Initialize User search service.

        Args:
            db: Database session
            tenant_context: Current tenant context
            is_admin_bypass: Whether admin is bypassing tenant filter
        """
        self.db = db
        self.tenant_context = tenant_context
        self.is_admin_bypass = is_admin_bypass
        self.query_builder = TenantAwareQueryBuilder(
            domain=SearchableEntity.USERS,
            model=User,
            tenant_context=tenant_context,
            is_admin_bypass=is_admin_bypass,
        )

    async def search(
        self,
        filter_request: FilterRequest,
    ) -> Tuple[List[User], FilterMetadata]:
        """
        Search users with filters.

        Args:
            filter_request: Filter request

        Returns:
            Tuple of (users, metadata)
        """
        logger.info(
            f"User search: filters={len(filter_request.filters)}, "
            f"search_query={filter_request.search_query}, "
            f"page={filter_request.pagination.page}"
        )

        # Execute query with pagination
        users, metadata = await self.query_builder.execute_with_pagination(
            db=self.db,
            filter_request=filter_request,
        )

        logger.info(
            f"User search results: {len(users)} items, " f"total={metadata.total_count}"
        )

        return users, metadata
