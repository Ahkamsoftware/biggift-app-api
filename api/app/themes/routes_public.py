"""
Public Theme Catalog Routes
===========================

Public-facing theme browsing and search endpoints.
No authentication required (optional auth for enhanced visibility).

Endpoints:
- GET /browse - Theme catalog with pagination and search
- GET /{slug} - Theme detail pages
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

from app.core.db import get_session
from app.core.ratelimit import rate_limit
from app.core.pagination import PaginatedParams, PaginatedResponse
from app.auth.dependencies import get_optional_current_user
from app.users.models import User
from app.themes.theme_service import ThemePublicService
from app.themes.schemas import ThemeResponse, ThemePriceBreakdown
from app.themes.enums import ThemeType
from app.themes.pricing_service import ThemePricingService
from app.themes.stock_service import ThemeStockService


router = APIRouter(prefix="/themes", tags=["PUBLIC - THEMES"])


@router.get(
    "/browse",
    response_model=PaginatedResponse[ThemeResponse],
    summary="Browse theme catalog",
    dependencies=[Depends(rate_limit(30, 60))],
    description="""
    Browse published themes with advanced search and pagination.
    
    **Access Control:**
    - **Role Required**: None (Public endpoint)
    - **Optional Auth**: Authenticated users may see additional platform/vendor themes based on visibility rules.
    - **Scope**: Public
    
    **Filtering Options:**
    - `theme_type`: Filter by theme type (PLATFORM, CAMPAIGN).
    - `search`: Search themes by title or description.
    
    **Pagination:**
    - `page`: Page number (default: 1)
    - `page_size`: Items per page (default: 20, max: 100)
    """,
)
async def browse_themes(
    theme_type: Optional[ThemeType] = None,
    params: PaginatedParams = Depends(),
    db: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    Paginated endpoint to browse published themes.
    Enforces visibility based on user status (Guest vs Authenticated).
    """
    result = await ThemePublicService.get_published_themes(
        db=db,
        params=params,
        theme_type=theme_type,
        current_user=current_user
    )

    # Convert SQLAlchemy models to Pydantic schemas then to dicts
    # Note: ThemeResponse.model_validate handles the conversion
    serialized_data = [
        ThemeResponse.model_validate(theme).model_dump()
        for theme in result["data"]
    ]

    return {
        "data": serialized_data,
        "meta": result["meta"]
    }


@router.get(
    "/{slug}",
    response_model=ThemeResponse,
    dependencies=[Depends(rate_limit(60, 60))],
    summary="Get theme details by slug",
    description="""
    Retrieve complete theme information using URL-friendly slug identifier.
    
    **Access Control:**
    - **Role Required**: None (Public endpoint)
    - **Scope**: Public
    - **Rate Limit**: 60 requests per minute per IP
    
    **Returns:**
    - Complete theme details
    - Pricing summary
    - Stock availability
    """,
)
async def get_theme_public(
    slug: str,
    db: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    Fetch full details for a theme by slug.
    Enforces visibility constraints.
    """
    theme = await ThemePublicService.get_theme_by_slug(
        db=db,
        slug=slug,
        current_user=current_user
    )

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Theme not found or unavailable."
        )

    # Convert to response schema
    response_data = ThemeResponse.model_validate(theme)

    # Add pricing
    pricing_service = ThemePricingService()
    price_breakdown = await pricing_service.calculate_theme_price(db, theme)
    response_data.price_breakdown = ThemePriceBreakdown(**price_breakdown)

    # Add availability
    stock_service = ThemeStockService()
    availability = await stock_service.check_theme_availability(db, theme)
    response_data.is_available = availability["is_available"]

    return response_data
