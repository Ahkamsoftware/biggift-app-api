"""
Vendor Employee Product Catalog Routes
======================================
"""

from fastapi import APIRouter, Depends, Query, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, List

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.core.profile_resolver import ProfileType
from app.profiles.dependencies import get_current_user_profile
from app.users.models import User
from app.users.enums import UserType
from app.profiles.models import EmployeeProfile
from app.core.pagination import PaginatedParams
from app.products.service import CatalogService
from app.products.schemas import ProductRead

router = APIRouter(prefix="/catalog", tags=["VENDOR - CATALOG"])


@router.get("/browse")
async def browse_vendor_catalog(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None, min_length=2),
    sort_by: Optional[str] = Query("created_at"),
    sort_desc: bool = Query(True),
    category_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """
    Browse published products curated specifically for the vendor.
    """
    if current_user.user_type != UserType.VENDOR_EMPLOYEE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Vendor Employees can access this catalog.",
        )

    if not isinstance(profile, EmployeeProfile) or not profile.vendor_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Employee profile not found or not associated with a vendor.",
        )

    params = PaginatedParams(
        page=page,
        page_size=size,
        search=search,
        sort_by=sort_by,
        sort_order="desc" if sort_desc else "asc",
    )

    return await CatalogService.get_vendor_published_products(
        db=db, params=params, vendor_id=profile.vendor_id, category_id=category_id
    )
