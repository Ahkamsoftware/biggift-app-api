"""
Tenant-Aware Query Builder

Core query construction with automatic tenant filter injection,
filter validation, and pagination handling.
"""

import logging
from typing import Any, Dict, List, Optional, Tuple, Type
from datetime import datetime
from sqlalchemy import select, Select, func, or_, and_
from sqlalchemy.orm import DeclarativeMeta
from sqlalchemy.ext.asyncio import AsyncSession

from app.search.models import SearchableEntity, TenantScope, get_domain_config
from app.search.filter_schemas import (
    FilterRequest,
    FilterCriteria,
    FilterOperator,
    SortCriteria,
    SortDirection,
    FilterMetadata,
)
from app.core.tenant_context import TenantContext
from app.core.exceptions import ValidationError

logger = logging.getLogger(__name__)


class FilterValidator:
    """Validates filters against domain-specific whitelists"""

    def __init__(self, domain: SearchableEntity):
        self.domain = domain
        self.config = get_domain_config(domain)

    def validate_filter(self, filter_criteria: FilterCriteria) -> None:
        """
        Validate a filter criteria against domain config.

        Raises:
            ValidationError: If filter is invalid
        """
        # Check if field is filterable
        if filter_criteria.field not in self.config.filterable_fields:
            raise ValidationError(
                f"Filter field not supported", details={"field": filter_criteria.field}
            )

        # Validate operator for field type (basic validation)
        # In production, you'd have more sophisticated type checking
        if filter_criteria.operator == FilterOperator.RANGE:
            if not isinstance(filter_criteria.value, dict):
                raise ValidationError(
                    "RANGE operator requires dict with min/max",
                    details={"field": filter_criteria.field},
                )

    def validate_sort(self, sort_criteria: SortCriteria) -> None:
        """
        Validate sort criteria against domain config.

        Raises:
            ValidationError: If sort field is invalid
        """
        if sort_criteria.field not in self.config.sortable_fields:
            raise ValidationError(
                f"Sort field not supported", details={"field": sort_criteria.field}
            )


class TenantAwareQueryBuilder:
    """
    Builds SQLAlchemy queries with automatic tenant filter injection.

    This is the core security component that ensures tenant isolation.
    """

    def __init__(
        self,
        domain: SearchableEntity,
        model: Type[DeclarativeMeta],
        tenant_context: Optional[TenantContext] = None,
        is_admin_bypass: bool = False,
    ):
        """
        Initialize query builder.

        Args:
            domain: Searchable domain
            model: SQLAlchemy model class
            tenant_context: Current tenant context (None for non-vendor users)
            is_admin_bypass: Whether admin is explicitly bypassing tenant filter
        """
        self.domain = domain
        self.model = model
        self.tenant_context = tenant_context
        self.is_admin_bypass = is_admin_bypass
        self.config = get_domain_config(domain)
        self.validator = FilterValidator(domain)

    def build_query(
        self,
        filter_request: FilterRequest,
        user_id: Optional[int] = None,
    ) -> Select:
        """
        Build complete query with tenant filters, user filters, sorting, and pagination.

        Args:
            filter_request: Filter request from user
            user_id: Current user ID (for owner-only scoping)

        Returns:
            SQLAlchemy Select statement
        """
        # Start with base query
        query = select(self.model)

        # Apply tenant filter (CRITICAL SECURITY STEP)
        query = self._apply_tenant_filter(query, user_id)

        # Apply user-provided filters
        query = self._apply_user_filters(query, filter_request.filters)

        # Apply full-text search if provided
        if filter_request.search_query and self.config.searchable_fields:
            query = self._apply_search(query, filter_request.search_query)

        # Apply sorting
        sort_criteria = filter_request.sort or SortCriteria(
            field=self.config.default_sort,
            direction=SortDirection(self.config.default_sort_direction),
        )
        self.validator.validate_sort(sort_criteria)
        query = self._apply_sorting(query, sort_criteria)

        return query

    def _apply_tenant_filter(
        self,
        query: Select,
        user_id: Optional[int] = None,
    ) -> Select:
        """
        Apply tenant filter based on domain configuration.

        This is ALWAYS applied first, before any user filters.
        """
        # Admin bypass (explicit and audited)
        if self.is_admin_bypass:
            logger.warning(
                f"Admin bypass: Tenant filter skipped for {self.domain.value}",
                extra={"domain": self.domain.value, "admin_bypass": True},
            )
            return query

        # Apply tenant filter based on scope
        if self.config.tenant_scope == TenantScope.GLOBAL:
            # No tenant filtering for global content
            return query

        elif self.config.tenant_scope == TenantScope.OWNER_ONLY:
            # Owner-only: Filter by user_id
            if user_id is None:
                raise ValidationError("User ID required for owner-only search")
            return query.where(getattr(self.model, "user_id") == user_id)

        elif self.config.tenant_scope == TenantScope.SINGLE:
            # Single tenant: Filter by exact tenant_id
            if self.tenant_context is None:
                raise ValidationError(
                    "Tenant context required for tenant-scoped search"
                )

            if self.config.tenant_field is None:
                raise ValidationError(
                    f"Tenant field not configured for domain {self.domain.value}"
                )
            tenant_field = getattr(self.model, self.config.tenant_field)
            return query.where(tenant_field == self.tenant_context.vendor_id)

        elif self.config.tenant_scope == TenantScope.MULTI:
            # Multi-tenant: Include vendor's items + global items (vendor_id IS NULL)
            if self.config.tenant_field is None:
                # Fallback or strict error depending on requirements
                # For MULTI, if no field, we can't filter
                return query

            tenant_field = getattr(self.model, self.config.tenant_field)
            if self.tenant_context is None:
                # Non-vendor users see only global items
                return query.where(tenant_field.is_(None))
            else:
                # Vendor users see their items + global items
                return query.where(
                    or_(
                        tenant_field == self.tenant_context.vendor_id,
                        tenant_field.is_(None),
                    )
                )

        return query

    def _apply_user_filters(
        self,
        query: Select,
        filters: List[FilterCriteria],
    ) -> Select:
        """Apply user-provided filters"""
        for filter_criteria in filters:
            # Validate filter
            self.validator.validate_filter(filter_criteria)

            # Get model field
            field = getattr(self.model, filter_criteria.field)

            # Apply operator
            if filter_criteria.operator == FilterOperator.EQ:
                query = query.where(field == filter_criteria.value)

            elif filter_criteria.operator == FilterOperator.IN:
                query = query.where(field.in_(filter_criteria.value))

            elif filter_criteria.operator == FilterOperator.RANGE:
                min_val = filter_criteria.value.get("min")
                max_val = filter_criteria.value.get("max")
                if min_val is not None:
                    query = query.where(field >= min_val)
                if max_val is not None:
                    query = query.where(field <= max_val)

            elif filter_criteria.operator == FilterOperator.CONTAINS:
                query = query.where(field.ilike(f"%{filter_criteria.value}%"))

            elif filter_criteria.operator == FilterOperator.GT:
                query = query.where(field > filter_criteria.value)

            elif filter_criteria.operator == FilterOperator.LT:
                query = query.where(field < filter_criteria.value)

            elif filter_criteria.operator == FilterOperator.GTE:
                query = query.where(field >= filter_criteria.value)

            elif filter_criteria.operator == FilterOperator.LTE:
                query = query.where(field <= filter_criteria.value)

        return query

    def _apply_search(self, query: Select, search_query: str) -> Select:
        """Apply full-text search across searchable fields"""
        if not search_query or not self.config.searchable_fields:
            return query

        # Build OR condition across all searchable fields
        search_conditions = []
        for field_name in self.config.searchable_fields:
            field = getattr(self.model, field_name)
            search_conditions.append(field.ilike(f"%{search_query}%"))

        if search_conditions:
            query = query.where(or_(*search_conditions))

        return query

    def _apply_sorting(self, query: Select, sort_criteria: SortCriteria) -> Select:
        """Apply sorting"""
        field = getattr(self.model, sort_criteria.field)

        if sort_criteria.direction == SortDirection.ASC:
            query = query.order_by(field.asc())
        else:
            query = query.order_by(field.desc())

        return query

    async def execute_with_pagination(
        self,
        db: AsyncSession,
        filter_request: FilterRequest,
        user_id: Optional[int] = None,
    ) -> Tuple[List[Any], FilterMetadata]:
        """
        Execute query with pagination and return results + metadata.

        Args:
            db: Database session
            filter_request: Filter request
            user_id: Current user ID

        Returns:
            Tuple of (results, metadata)
        """
        # Build base query
        base_query = self.build_query(filter_request, user_id)

        # Get total count (for pagination metadata)
        count_query = select(func.count()).select_from(base_query.subquery())
        total_count_result = await db.execute(count_query)
        total_count = total_count_result.scalar() or 0

        # Apply pagination
        paginated_query = base_query.offset(filter_request.pagination.offset).limit(
            filter_request.pagination.limit
        )

        # Execute query
        result = await db.execute(paginated_query)
        items = list(result.scalars().all())

        # Build metadata
        total_pages = (
            total_count + filter_request.pagination.page_size - 1
        ) // filter_request.pagination.page_size

        metadata = FilterMetadata(
            total_count=total_count,
            page=filter_request.pagination.page,
            page_size=filter_request.pagination.page_size,
            total_pages=total_pages,
            has_next=filter_request.pagination.page < total_pages,
            has_previous=filter_request.pagination.page > 1,
            as_of=datetime.utcnow(),
            is_realtime=True,  # Will be set to False if cached
            cache_ttl=None,
        )

        return items, metadata
