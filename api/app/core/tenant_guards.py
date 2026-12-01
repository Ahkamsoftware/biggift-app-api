"""
Tenant Guards for BigWish Multi-Tenancy

This module provides tenant isolation enforcement mechanisms:
1. TenantScopedRepository - Auto-injects vendor_id filters
2. Tenant guard decorators - Validates resource ownership
3. Query validation utilities - Prevents accidental data leaks

SECURITY PRINCIPLE: Every vendor-scoped query MUST include vendor_id filter.
These guards make it impossible for developers to accidentally bypass isolation.
"""

import logging
from typing import TypeVar, Generic, Type, Optional, List, Any, cast
from functools import wraps
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, Select
from sqlalchemy.orm import DeclarativeMeta

from app.core.tenant_context import TenantContext
from app.core.security_audit import security_audit_service, SecurityEventType

logger = logging.getLogger(__name__)

ModelType = TypeVar("ModelType")


class TenantScopedRepository(Generic[ModelType]):
    """
    Base repository for tenant-scoped models.

    This repository automatically injects vendor_id filters on all queries,
    preventing developers from accidentally querying across vendors.

    Usage:
        class ProductRepository(TenantScopedRepository[Product]):
            pass

        repo = ProductRepository(Product, db, tenant_context)
        products = await repo.get_all()  # Automatically filtered by vendor_id
    """

    def __init__(
        self,
        model: Type[ModelType],
        db: AsyncSession,
        tenant_context: TenantContext,
    ):
        """
        Initialize repository.

        Args:
            model: SQLAlchemy model class
            db: Database session
            tenant_context: Current tenant context
        """
        self.model = model
        self.db = db
        self.tenant_context = tenant_context
        self.vendor_id = tenant_context.vendor_id

        # Verify model has vendor_id column
        if not hasattr(model, "vendor_id"):
            raise ValueError(
                f"Model {model.__name__} does not have vendor_id column. "
                "TenantScopedRepository can only be used with vendor-scoped models."
            )

    def _base_query(self) -> Select:
        """
        Create base query with vendor_id filter automatically injected.
        """
        return select(self.model).where(
            cast(Any, self.model).vendor_id == self.vendor_id
        )

    async def get_by_id(self, id: int) -> Optional[ModelType]:
        """
        Get single record by ID (vendor-scoped).
        """
        result = await self.db.execute(
            self._base_query().where(cast(Any, self.model).id == id)
        )
        return result.scalar_one_or_none()

    async def get_all(
        self, limit: Optional[int] = None, offset: Optional[int] = None
    ) -> List[ModelType]:
        """
        Get all records (vendor-scoped).

        Args:
            limit: Maximum number of records
            offset: Number of records to skip

        Returns:
            List of model instances
        """
        query = self._base_query()

        if offset:
            query = query.offset(offset)
        if limit:
            query = query.limit(limit)

        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def create(self, **kwargs) -> ModelType:
        """
        Create new record with vendor_id automatically injected.

        Args:
            **kwargs: Model field values

        Returns:
            Created model instance
        """
        # Automatically inject vendor_id
        kwargs["vendor_id"] = self.vendor_id

        instance = self.model(**kwargs)
        self.db.add(instance)
        await self.db.commit()
        await self.db.refresh(instance)

        logger.info(
            f"Created {self.model.__name__} id={cast(Any, instance).id} "
            f"for vendor_id={self.vendor_id}"
        )

        return instance

    async def update(self, id: int, **kwargs) -> Optional[ModelType]:
        """
        Update record (vendor-scoped).

        Args:
            id: Record ID
            **kwargs: Fields to update

        Returns:
            Updated model instance or None if not found
        """
        # Prevent vendor_id modification
        if "vendor_id" in kwargs:
            raise ValueError("Cannot modify vendor_id (immutable)")

        instance = await self.get_by_id(id)
        if not instance:
            return None

        for key, value in kwargs.items():
            setattr(instance, key, value)

        await self.db.commit()
        await self.db.refresh(instance)

        logger.info(
            f"Updated {self.model.__name__} id={id} for vendor_id={self.vendor_id}"
        )

        return instance

    async def delete(self, id: int) -> bool:
        """
        Delete record (vendor-scoped).

        Args:
            id: Record ID

        Returns:
            True if deleted, False if not found
        """
        instance = await self.get_by_id(id)
        if not instance:
            return False

        await self.db.delete(instance)
        await self.db.commit()

        logger.info(
            f"Deleted {self.model.__name__} id={id} for vendor_id={self.vendor_id}"
        )

        return True


# ============================================================================
# TENANT GUARD DECORATORS
# ============================================================================


def enforce_tenant_match(resource_param: str = "resource"):
    """
    Decorator to enforce tenant match on resource access.

    This decorator validates that a resource belongs to the current vendor
    before allowing access. Use this for endpoints that access specific resources.

    Usage:
        @app.get("/products/{product_id}")
        @enforce_tenant_match(resource_param="product")
        async def get_product(
            product_id: int,
            product: Product = Depends(get_product_by_id),
            tenant_context: TenantContext = Depends(require_tenant_context)
        ):
            # product.vendor_id is guaranteed to match tenant_context.vendor_id
            return product

    Args:
        resource_param: Name of the parameter containing the resource

    Raises:
        HTTPException 403: If resource belongs to different vendor
    """

    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Extract tenant context
            tenant_context: Optional[TenantContext] = kwargs.get("tenant_context")

            if not tenant_context:
                logger.error(
                    f"enforce_tenant_match: No tenant context in {func.__name__}"
                )
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Tenant context missing",
                )

            # Extract resource
            resource = kwargs.get(resource_param)

            if not resource:
                logger.error(
                    f"enforce_tenant_match: No resource '{resource_param}' "
                    f"in {func.__name__}"
                )
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Resource parameter missing",
                )

            # Check if resource has vendor_id
            if not hasattr(resource, "vendor_id"):
                logger.error(
                    f"enforce_tenant_match: Resource {type(resource).__name__} "
                    "has no vendor_id"
                )
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Resource is not vendor-scoped",
                )

            # Validate tenant match
            if resource.vendor_id != tenant_context.vendor_id:
                logger.warning(
                    f"TENANT MISMATCH: user vendor_id={tenant_context.vendor_id} "
                    f"attempted to access resource vendor_id={resource.vendor_id}"
                )

                # Log security violation
                db: Optional[AsyncSession] = kwargs.get("db")
                if db:
                    await security_audit_service.log_tenant_violation(
                        db=db,
                        user_id=tenant_context.user_id,
                        user_email="",  # Would need to pass user object
                        user_type=tenant_context.user_type.value,
                        user_vendor_id=tenant_context.vendor_id,
                        resource_type=type(resource).__name__,
                        resource_id=str(getattr(resource, "id", "unknown")),
                        resource_vendor_id=resource.vendor_id,
                        endpoint=f"{func.__module__}.{func.__name__}",
                        http_method="",
                    )

                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied: resource belongs to different vendor",
                )

            # Tenant match validated, proceed
            return await func(*args, **kwargs)

        return wrapper

    return decorator


# ============================================================================
# QUERY VALIDATION UTILITIES
# ============================================================================


def validate_tenant_access(
    resource: Any, tenant_context: TenantContext, resource_type: str = "Resource"
) -> None:
    """
    Validate that a resource belongs to the current vendor.

    This is a utility function for manual validation in service layer.

    Usage:
        product = await db.get(Product, product_id)
        validate_tenant_access(product, tenant_context, "Product")

    Args:
        resource: Resource to validate
        tenant_context: Current tenant context
        resource_type: Resource type name (for error messages)

    Raises:
        HTTPException 403: If resource belongs to different vendor
        HTTPException 404: If resource is None
    """
    if resource is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"{resource_type} not found",
        )

    if not hasattr(resource, "vendor_id"):
        logger.error(f"validate_tenant_access: {resource_type} has no vendor_id")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"{resource_type} is not vendor-scoped",
        )

    if cast(Any, resource).vendor_id != tenant_context.vendor_id:
        logger.warning(
            f"TENANT MISMATCH: user vendor_id={tenant_context.vendor_id} "
            f"attempted to access {resource_type} vendor_id={cast(Any, resource).vendor_id}"
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied: {resource_type} belongs to different vendor",
        )


def inject_tenant_filter(query: Select, model: Type[Any], vendor_id: int) -> Select:
    """
    Inject vendor_id filter into a query.

    This is a utility for manually adding tenant filters to complex queries.

    Usage:
        query = select(Product).join(Category)
        query = inject_tenant_filter(query, Product, vendor_id)

    Args:
        query: SQLAlchemy select statement
        model: Model class to filter
        vendor_id: Vendor ID to filter by

    Returns:
        Query with vendor filter injected
    """
    if not hasattr(model, "vendor_id"):
        logger.warning(
            f"inject_tenant_filter: {model.__name__} has no vendor_id, skipping"
        )
        return query

    return query.where(cast(Any, model).vendor_id == vendor_id)


def is_vendor_scoped_model(model: Type[Any]) -> bool:
    """
    Check if a model is vendor-scoped (has vendor_id column).

    Usage:
        if is_vendor_scoped_model(Product):
            # Apply tenant filter
            ...

    Args:
        model: Model class to check

    Returns:
        True if model has vendor_id column
    """
    return hasattr(model, "vendor_id")


# ============================================================================
# TENANT-SAFE QUERY HELPERS
# ============================================================================


async def get_or_404_tenant_scoped(
    db: AsyncSession,
    model: Type[ModelType],
    id: int,
    tenant_context: TenantContext,
) -> ModelType:
    """
    Get a record by ID with tenant validation, or raise 404.

    This is a convenience function that combines get + tenant validation.

    Usage:
        product = await get_or_404_tenant_scoped(
            db, Product, product_id, tenant_context
        )

    Args:
        db: Database session
        model: Model class
        id: Record ID
        tenant_context: Current tenant context

    Returns:
        Model instance

    Raises:
        HTTPException 404: If not found or belongs to different vendor
    """
    result = await db.execute(
        select(model).where(
            cast(Any, model).id == id,
            cast(Any, model).vendor_id == tenant_context.vendor_id,
        )
    )
    instance = result.scalar_one_or_none()

    if not instance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"{model.__name__} not found",
        )

    return instance
