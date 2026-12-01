"""
Banner Public Routes

Listing active, scheduled banners for frontend display.
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.banners.service import BannerService
from app.banners.enums import TargetPage
from app.banners.schemas import BannerResponse

router = APIRouter(prefix="/banners", tags=["Public Banners"])


@router.get("/", response_model=List[BannerResponse])
async def list_active_banners(
    target_page: TargetPage = Query(..., description="Page to fetch banners for (home, product, etc.)"),
    db: AsyncSession = Depends(get_session)
):
    """
    Fetch active banners for a specific page.
    Filters: is_active=True, Step=3, and current schedule range.
    """
    return await BannerService.list_banners_public(db, target_page)
