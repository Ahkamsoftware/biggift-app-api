"""
Tenant Context Infrastructure for BigWish Multi-Tenancy

This module provides tenant context resolution and injection for vendor isolation.
Tenant context is derived from authenticated user's profile and injected into request scope.

SECURITY PRINCIPLE: Vendor ID is NEVER trusted from client input. It is always
derived server-side from the database-loaded profile.
"""

from app.profiles.models import EmployeeProfile
from app.profiles.models import VendorProfile
import logging
from dataclasses import dataclass
from typing import Optional
from fastapi import Request, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.db import get_session
from app.auth.dependencies import get_optional_current_user
from app.core.profile_resolver import profile_resolver, ProfileType

# from app.profiles.models import VendorProfile, EmployeeProfile
from app.vendors.models import Vendor, VendorStatus
from app.users.models import User
from app.users.enums import UserType

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class TenantContext:
    """
    Immutable tenant context for a request.

    This context is injected into request scope after profile resolution.
    It represents the trusted vendor identity for the current user.

    Attributes:
        vendor_id: The tenant identifier (immutable)
        vendor_slug: URL-safe vendor identifier
        vendor_status: Current vendor status (active/suspended/archived)
        is_vendor_user: Whether user is vendor-scoped
        user_id: Associated user ID
        user_type: User's type (for logging/audit)
    """

    vendor_id: int
    vendor_slug: str
    vendor_status: VendorStatus
    is_vendor_user: bool
    user_id: int
    user_type: UserType

    @property
    def is_active(self) -> bool:
        """Check if vendor is currently active"""
        return self.vendor_status == VendorStatus.ACTIVE

    @property
    def is_suspended(self) -> bool:
        """Check if vendor is suspended"""
        return self.vendor_status == VendorStatus.SUSPENDED

    def __repr__(self) -> str:
        return (
            f"<TenantContext vendor_id={self.vendor_id} "
            f"user_id={self.user_id} status={self.vendor_status}>"
        )


class TenantContextResolver:
    """
    Resolves tenant context from authenticated user's profile.

    This is a critical security component that:
    1. Extracts vendor_id from database-loaded profile (never from client)
    2. Validates vendor exists and loads vendor details
    3. Creates immutable TenantContext
    4. Handles non-vendor users gracefully

    SECURITY: This resolver MUST run AFTER profile resolution.
    """

    async def resolve(
        self, user: User, profile: ProfileType, db: AsyncSession
    ) -> Optional[TenantContext]:
        """
        Resolve tenant context for a user.

        Args:
            user: Authenticated user
            profile: User's resolved profile
            db: Database session

        Returns:
            TenantContext if user is vendor-scoped, None otherwise

        Raises:
            HTTPException: If vendor doesn't exist or is in invalid state
        """
        # Extract vendor_id from profile
        vendor_id = self._extract_vendor_id(profile)

        # Non-vendor users have no tenant context
        if vendor_id is None:
            logger.debug(
                f"User {user.id} ({user.user_type.value}) is not vendor-scoped, "
                "no tenant context"
            )
            return None

        # Load vendor details from database
        vendor = await self._load_vendor(vendor_id, db)

        if not vendor:
            logger.critical(
                f"TENANT CONTEXT CORRUPTION: Profile references non-existent vendor. "
                f"user_id={user.id}, vendor_id={vendor_id}",
                extra={
                    "user_id": user.id,
                    "vendor_id": vendor_id,
                    "severity": "CRITICAL",
                },
            )
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Tenant context error: vendor not found",
            )

        # Create immutable tenant context
        context = TenantContext(
            vendor_id=vendor.id,
            vendor_slug=vendor.slug,
            vendor_status=vendor.status,
            is_vendor_user=True,
            user_id=user.id,
            user_type=user.user_type,
        )

        logger.info(
            f"Tenant context resolved: user_id={user.id}, vendor_id={vendor.id}, "
            f"status={vendor.status.value}"
        )

        return context

    async def resolve_from_host(
        self, host: str, db: AsyncSession
    ) -> Optional[TenantContext]:
        """
        Resolve tenant context from request Host/Domain.

        This allows resolving the tenant for unauthenticated requests
        on brand-specific domains or subdomains.
        """
        # Strip port if present
        domain = host.split(":")[0]

        # In BigWish, we can identify vendors by their slug in the subdomain
        # e.g., google.bigwish.com -> slug = "google"
        parts = domain.split(".")
        if len(parts) >= 3:
            slug = parts[0]
            result = await db.execute(select(Vendor).where(Vendor.slug == slug))
            vendor = result.scalar_one_or_none()

            if vendor:
                return TenantContext(
                    vendor_id=vendor.id,
                    vendor_slug=vendor.slug,
                    vendor_status=vendor.status,
                    is_vendor_user=False,  # Host resolution doesn't imply a specific user
                    user_id=0,
                    user_type=UserType.NORMAL_USER,
                )

        return None

    def _extract_vendor_id(self, profile: ProfileType) -> Optional[int]:
        """
        Extract vendor_id from profile.

        Only VendorProfile and EmployeeProfile have vendor associations.

        Args:
            profile: User's profile

        Returns:
            vendor_id if profile is vendor-scoped, None otherwise
        """
        if isinstance(profile, (VendorProfile, EmployeeProfile)):
            return profile.vendor_id
        return None

    from app.profiles.models import VendorProfile, EmployeeProfile

    async def _load_vendor(self, vendor_id: int, db: AsyncSession) -> Optional[Vendor]:
        """
        Load vendor from database.

        Args:
            vendor_id: Vendor identifier
            db: Database session

        Returns:
            Vendor object or None if not found
        """
        result = await db.execute(select(Vendor).where(Vendor.id == vendor_id))
        return result.scalar_one_or_none()


# Global singleton instance
tenant_context_resolver = TenantContextResolver()


# ============================================================================
# DEPENDENCY INJECTION FUNCTIONS
# ============================================================================


async def get_tenant_context(
    request: Request,
    user: Optional[User] = Depends(get_optional_current_user),
    db: AsyncSession = Depends(get_session),
) -> Optional[TenantContext]:
    """
    FastAPI dependency to get tenant context for current request.

    This dependency:
    1. Checks if tenant context already exists in request state (cached)
    2. If not, resolves profile and tenant context
    3. Caches in request state for subsequent use
    """
    # Check if already resolved (cached in request state)
    if hasattr(request.state, "tenant_context"):
        return request.state.tenant_context

    # Get user - use dependency first, then fallback to request state
    if user is None:
        if hasattr(request.state, "user"):
            user = request.state.user

    if user is None:
        logger.warning("get_tenant_context called without authenticated user")
        return None

    # Resolve profile
    profile = await profile_resolver.resolve(user, db)

    # Resolve tenant context from profile
    tenant_context = await tenant_context_resolver.resolve(user, profile, db)

    # If still not resolved (e.g. for unauthenticated frontend), try Host-based resolution
    if not tenant_context:
        host = request.headers.get("host")
        if host:
            tenant_context = await tenant_context_resolver.resolve_from_host(host, db)

    # Cache in request state
    request.state.tenant_context = tenant_context

    return tenant_context


async def get_public_tenant_context(
    request: Request,
    db: AsyncSession = Depends(get_session),
) -> Optional[TenantContext]:
    """
    FastAPI dependency to get tenant context for PUBLIC requests.
    Strictly resolves from Host header to avoid triggering auth requirements.
    """
    # Check if already resolved
    if hasattr(request.state, "tenant_context"):
        return request.state.tenant_context

    host = request.headers.get("host")
    tenant_context = None
    if host:
        tenant_context = await tenant_context_resolver.resolve_from_host(host, db)

    # Cache in request state
    request.state.tenant_context = tenant_context

    return tenant_context


async def require_tenant_context(
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
) -> TenantContext:
    """
    FastAPI dependency that REQUIRES tenant context.

    Use this for endpoints that are ONLY for vendor users.

    Usage:
        @app.get("/vendor/dashboard")
        async def vendor_dashboard(
            tenant_context: TenantContext = Depends(require_tenant_context)
        ):
            # tenant_context is guaranteed to exist
            vendor_id = tenant_context.vendor_id
            ...

    Raises:
        HTTPException 403: If user is not vendor-scoped

    Returns:
        TenantContext (never None)
    """
    if tenant_context is None:
        logger.warning("require_tenant_context: User is not vendor-scoped")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This endpoint is only accessible to vendor users",
        )

    return tenant_context


async def require_active_vendor(
    tenant_context: TenantContext = Depends(require_tenant_context),
) -> TenantContext:
    """
    FastAPI dependency that requires ACTIVE vendor.

    Use this for endpoints that should be blocked for suspended vendors.

    Usage:
        @app.post("/products")
        async def create_product(
            tenant_context: TenantContext = Depends(require_active_vendor)
        ):
            # Vendor is guaranteed to be active
            ...

    Raises:
        HTTPException 403: If vendor is suspended or archived

    Returns:
        TenantContext with active vendor
    """
    if not tenant_context.is_active:
        logger.warning(
            f"require_active_vendor: Vendor {tenant_context.vendor_id} is "
            f"{tenant_context.vendor_status.value}"
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Vendor is {tenant_context.vendor_status.value}. "
            "Contact support for assistance.",
        )

    return tenant_context


def get_vendor_id_from_context(
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
) -> Optional[int]:
    """
    Convenience dependency to extract vendor_id from context.

    Usage:
        @app.get("/products")
        async def get_products(
            vendor_id: Optional[int] = Depends(get_vendor_id_from_context)
        ):
            if vendor_id:
                # Filter by vendor
                ...

    Returns:
        vendor_id if context exists, None otherwise
    """
    return tenant_context.vendor_id if tenant_context else None
