"""
Theme Administrative API Routes
===============================

FastAPI endpoints for theme management, creation, and state transitions.
Accessible to users with ADMIN or VENDOR_ADMIN roles.
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.auth.dependencies import require_user_types
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.db import get_session
from app.auth.dependencies import get_current_user, get_optional_current_user
from app.core.ratelimit import rate_limit
from app.users.models import User
from app.themes.models import Theme, ThemeProduct
from app.themes.schemas import (
    ThemeCreate,
    ThemeUpdate,
    ThemeResponse,
    ThemeListResponse,
    ThemeStateTransition,
    ThemeAvailability,
    ThemePriceBreakdown,
)
from app.themes.enums import ThemeStatus, ThemeType
from app.themes.visibility_service import ThemeVisibilityService
from app.themes.pricing_service import ThemePricingService
from app.themes.state_machine import ThemeStateMachine
from app.themes.stock_service import ThemeStockService


router = APIRouter(prefix="/themes", tags=["ADMIN - THEMES"])


@router.post("/", response_model=ThemeResponse, status_code=status.HTTP_201_CREATED)
async def create_theme(
    theme_data: ThemeCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Create a new theme (Platform, Campaign, or Vendor)."""
    # Check permissions
    visibility_service = ThemeVisibilityService()

    # Validate theme type permissions
    if theme_data.theme_type in [ThemeType.PLATFORM, ThemeType.CAMPAIGN]:
        if current_user.user_type != "ADMIN":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only admins can create platform/campaign themes",
            )
    elif theme_data.theme_type == ThemeType.VENDOR:
        if current_user.user_type not in ["ADMIN", "VENDOR_ADMIN"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only admins or vendor admins can create vendor themes",
            )
        # Set vendor_id from user's profile
        if current_user.user_type == "VENDOR_ADMIN":
            theme_data.vendor_id = (
                current_user.profile.vendor_id if current_user.profile else None
            )

    # Check slug uniqueness
    stmt = select(Theme).where(Theme.slug == theme_data.slug)
    result = await db.execute(stmt)
    existing = result.scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Theme with slug '{theme_data.slug}' already exists",
        )

    # Create theme
    theme = Theme(
        theme_type=theme_data.theme_type,
        vendor_id=theme_data.vendor_id,
        created_by_user_id=current_user.id,
        title=theme_data.title,
        description=theme_data.description,
        slug=theme_data.slug,
        meta_description=theme_data.meta_description,
        meta_keywords=theme_data.meta_keywords,
        og_image_url=theme_data.og_image_url,
        selection_mode=theme_data.selection_mode,
        category_id=theme_data.category_id,
        subcategory_id=theme_data.subcategory_id,
        campaign_start_date=theme_data.campaign_start_date,
        campaign_end_date=theme_data.campaign_end_date,
        banner_image_url=theme_data.banner_image_url,
        is_featured=theme_data.is_featured,
        status=ThemeStatus.DRAFT,
    )

    db.add(theme)
    await db.flush()

    # Add products
    for product_data in theme_data.products:
        theme_product = ThemeProduct(
            theme_id=theme.id,
            product_id=product_data.product_id,
            display_order=product_data.display_order,
            added_by_user_id=current_user.id,
        )
        db.add(theme_product)

    await db.commit()
    await db.refresh(theme)

    return theme


@router.get(
    "/",
    response_model=ThemeListResponse,
    dependencies=[Depends(rate_limit(30, 60))],
)
async def list_themes(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status_filter: Optional[ThemeStatus] = None,
    theme_type: Optional[ThemeType] = None,
    is_featured: Optional[bool] = None,
    db: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """List themes visible to the current user based on visibility rules."""
    visibility_service = ThemeVisibilityService()

    # Build base query with visibility rules
    stmt = visibility_service.get_visible_themes_stmt(current_user, status_filter)

    # Apply additional filters
    if theme_type:
        stmt = stmt.where(Theme.theme_type == theme_type)
    if is_featured is not None:
        stmt = stmt.where(Theme.is_featured == is_featured)

    # Get total count
    from sqlalchemy import func

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total_result = await db.execute(count_stmt)
    total = total_result.scalar() or 0

    # Paginate
    stmt = stmt.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(stmt)
    themes = list(result.scalars().all())

    return ThemeListResponse.model_validate(
        {"themes": themes, "total": total, "page": page, "page_size": page_size}
    )


@router.get(
    "/{theme_id}",
    response_model=ThemeResponse,
    dependencies=[Depends(rate_limit(60, 60))],
)
async def get_theme(
    theme_id: int,
    include_pricing: bool = Query(False),
    db: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """Get theme details by ID (includes visibility checks)."""
    stmt = select(Theme).where(Theme.id == theme_id)
    result = await db.execute(stmt)
    theme = result.scalar_one_or_none()

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Theme not found"
        )

    # Check visibility
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_view_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this theme",
        )

    # Add pricing if requested
    response_data = ThemeResponse.from_orm(theme)

    if include_pricing:
        pricing_service = ThemePricingService()
        price_breakdown = await pricing_service.calculate_theme_price(db, theme)
        response_data.price_breakdown = ThemePriceBreakdown(**price_breakdown)

    # Add availability
    stock_service = ThemeStockService()
    availability = await stock_service.check_theme_availability(db, theme)
    response_data.is_available = availability["is_available"]

    return response_data


@router.patch("/{theme_id}", response_model=ThemeResponse)
async def update_theme(
    theme_id: int,
    theme_data: ThemeUpdate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Update theme details (Admin or Vendor Admin)."""
    stmt = select(Theme).where(Theme.id == theme_id)
    result = await db.execute(stmt)
    theme = result.scalar_one_or_none()

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Theme not found"
        )

    # Check edit permission
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_edit_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to edit this theme",
        )

    # Update fields
    update_data = theme_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(theme, field, value)

    await db.commit()
    await db.refresh(theme)

    return theme


@router.post(
    "/{theme_id}/transition",
    response_model=ThemeResponse,
    dependencies=[Depends(require_user_types("SUPER_ADMIN", "ADMIN", "VENDOR_ADMIN"))],
)
async def transition_theme_state(
    theme_id: int,
    transition: ThemeStateTransition,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Transition theme to a new state (e.g., Draft -> Published)."""
    stmt = select(Theme).where(Theme.id == theme_id)
    result = await db.execute(stmt)
    theme = result.scalar_one_or_none()

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Theme not found"
        )

    # Check permission based on target status
    visibility_service = ThemeVisibilityService()

    if transition.to_status == ThemeStatus.PUBLISHED:
        if not visibility_service.can_publish_theme(theme, current_user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to publish this theme",
            )
    elif transition.to_status == ThemeStatus.ARCHIVED:
        if not visibility_service.can_delete_theme(theme, current_user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to archive this theme",
            )
    else:
        if not visibility_service.can_edit_theme(theme, current_user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to modify this theme",
            )

    # Perform transition
    try:
        state_machine = ThemeStateMachine()
        updated_theme = await state_machine.transition_theme(
            db, theme, transition.to_status, current_user, transition.reason
        )
        return updated_theme
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{theme_id}/availability", response_model=ThemeAvailability)
async def check_theme_availability(
    theme_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Check theme stock availability.
    """
    stmt = select(Theme).where(Theme.id == theme_id)
    result = await db.execute(stmt)
    theme = result.scalar_one_or_none()

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Theme not found"
        )

    # Check visibility
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_view_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this theme",
        )

    # Check availability
    stock_service = ThemeStockService()
    availability = await stock_service.check_theme_availability(db, theme)

    return ThemeAvailability(**availability)


@router.get("/{theme_id}/pricing", response_model=ThemePriceBreakdown)
async def get_theme_pricing(
    theme_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get theme price breakdown.

    Price is always calculated server-side.
    """
    stmt = select(Theme).where(Theme.id == theme_id)
    result = await db.execute(stmt)
    theme = result.scalar_one_or_none()

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Theme not found"
        )

    # Check visibility
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_view_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this theme",
        )

    # Calculate pricing
    pricing_service = ThemePricingService()
    price_breakdown = await pricing_service.calculate_theme_price(db, theme)

    return ThemePriceBreakdown(**price_breakdown)
