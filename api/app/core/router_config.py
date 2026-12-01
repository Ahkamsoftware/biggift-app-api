"""
Router Registration Configuration

Centralized router registration using a 3-level domain-driven hierarchy.
Level 1: Feature Routers (Endpoints, Tags, Sub-Prefix)
Level 2: Domain Routers (Aggregators with Domain Prefix)
Level 3: Main App Router (Registry of Domain Routers)
"""

from fastapi import FastAPI
from app.core.config import settings

# Level 2 Domain Routers
from app.api.v1.auth.router import router as auth_domain_router
from app.api.v1.admin.router import router as admin_domain_router
from app.api.v1.vendor.router import router as vendor_domain_router
from app.api.v1.customer.router import router as customer_domain_router
from app.api.v1.public.router import router as public_domain_router
from app.api.v1.system.router import router as system_domain_router
from app.customizations.routes import router as customization_domain_router
from app.dashboard.router import router as dashboard_router


def register_routers(app: FastAPI) -> None:
    """
    Register domain-level routers in a clean, organized hierarchy.
    """

    # 1. AUTH DOMAIN
    app.include_router(
        auth_domain_router,
        prefix=f"{settings.API_V1_STR}",
    )
    # 2. DASHBOARD DOMAIN
    app.include_router(
        dashboard_router,
        prefix=f"{settings.API_V1_STR}",
    )

    # 3. ADMIN DOMAIN
    app.include_router(
        admin_domain_router,
        prefix=f"{settings.API_V1_STR}",
    )

    # 4. VENDOR DOMAIN
    app.include_router(
        vendor_domain_router,
        prefix=f"{settings.API_V1_STR}",
    )

    # 5. CUSTOMER DOMAIN
    app.include_router(
        customer_domain_router,
        prefix=f"{settings.API_V1_STR}",
    )

    # 6. PUBLIC DOMAIN
    app.include_router(
        public_domain_router,
        prefix=f"{settings.API_V1_STR}",
    )

    # 7. SYSTEM DOMAIN
    app.include_router(
        system_domain_router,
        prefix=f"{settings.API_V1_STR}",
    )

    # 8. CUSTOMIZATION DOMAIN
    app.include_router(
        customization_domain_router,
        prefix=f"{settings.API_V1_STR}",
    )
