"""
Vendor Employee Dashboard API Endpoints
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Dict, Any

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.core.profile_resolver import ProfileType
from app.profiles.dependencies import get_current_user_profile
from app.profiles.models import EmployeeProfile
from app.users.models import User
from app.users.enums import UserType
from app.analytics.employee_service import EmployeeAnalyticsService
from app.products.service import CatalogService
from app.core.pagination import PaginatedParams

router = APIRouter(prefix="/api/v1/vendor-dashboard", tags=["VENDOR - DASHBOARD"])


@router.get("/home")
async def get_vendor_employee_home(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
) -> Dict[str, Any]:
    """
    Get the Home Dashboard data for a Vendor Employee.
    Aggregates wallet balance, active categories, and curated products.
    """
    if current_user.user_type != UserType.VENDOR_EMPLOYEE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Vendor Employees can access this dashboard.",
        )

    if not isinstance(profile, EmployeeProfile) or not profile.vendor_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Employee profile not found or not associated with a vendor.",
        )

    vendor_id = profile.vendor_id

    # 1. Get Wallet & Order Summary
    analytics_service = EmployeeAnalyticsService(db=db, user_id=current_user.id)
    summary = await analytics_service.get_summary()

    # 2. Get Active Categories
    categories = await CatalogService.get_active_categories(db)

    # 3. Get Top Curated Products
    params = PaginatedParams(page=1, page_size=10, sort_order="desc")
    products_result = await CatalogService.get_vendor_published_products(
        db=db, vendor_id=vendor_id, params=params
    )

    return {
        "summary": summary,
        "categories": [
            {
                "id": c.id,
                "name": c.name,
                "slug": c.slug,
                "icon_url": c.icon_url,
                "display_order": c.display_order,
            }
            for c in categories
        ],
        "products": products_result.get("items", []),
        "total_products": products_result.get("total", 0),
    }
