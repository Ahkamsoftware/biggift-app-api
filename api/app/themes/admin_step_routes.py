"""
Admin Step-Based Theme Creation Routes

Production-grade router for admin multi-step theme creation workflow.
Follows the same pattern as product stepper architecture.

WORKFLOW:
Step 1: Basic Details → Creates theme draft
Step 2: Media Upload → Adds images
Step 3: Product Mapping → Associates products
Publish: Validates and publishes theme

PERMISSIONS:
- SUPER_ADMIN: Full access to all themes
- ADMIN: Full access to all themes
- VENDOR_ADMIN: Can create/edit VENDOR themes only
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query, File, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from datetime import datetime

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import require_permission
from app.core.permissions import (
    THEME_CREATE,
    THEME_READ,
    THEME_UPDATE,
    THEME_DELETE,
    THEME_PUBLISH,
    THEME_UPLOAD_MEDIA,
)
from app.core.media_service import MediaUploadService
from app.users.models import User
from app.themes.models import Theme, ThemeProduct
from app.themes.enums import ThemeStatus, ThemeType
from app.themes.step_schemas import (
    Step1ThemeCreate,
    Step1ThemeResponse,
    Step2ThemeUpdate,
    Step2ThemeResponse,
    Step3ProductMapping,
    Step3ThemeResponse,
    MappedProductInfo,
    PublishValidationResponse,
    ThemePublishRequest,
    ThemePublishResponse,
    ThemeStepProgress,
    AdminThemeListItem,
    AdminThemeListResponse,
)
from app.themes.theme_service import ThemeService
from app.themes.publish_validator import ThemePublishValidator
from app.themes.visibility_service import ThemeVisibilityService


router = APIRouter(prefix="/themes/multi-step", tags=["ADMIN - THEMES (MULTI-STEP)"])
cloudinary_service = MediaUploadService()


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================


async def get_theme_by_id(
    db: AsyncSession, theme_id: int, load_relationships: Optional[List[str]] = None
) -> Theme:
    """
    Fetch theme by ID with optional eager loading.

    Args:
        db: Database session
        theme_id: Theme ID
        load_relationships: List of relationships to eager load

    Returns:
        Theme instance

    Raises:
        HTTPException 404: If theme not found
    """
    query = select(Theme).where(Theme.id == theme_id)

    if load_relationships:
        for rel in load_relationships:
            query = query.options(selectinload(getattr(Theme, rel)))

    result = await db.execute(query)
    theme = result.scalar_one_or_none()

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Theme {theme_id} not found"
        )

    return theme


# ============================================================================
# STEP 1: BASIC DETAILS
# ============================================================================


@router.post(
    "/step-1",
    response_model=Step1ThemeResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Step 1: Create Theme Draft",
    description="Create a new theme draft with basic details and unique slug generation.",
)
@require_permission(THEME_CREATE)
async def create_theme_step1(
    theme_data: Step1ThemeCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step1ThemeResponse:
    """
    Step 1: Create theme draft with basic details.
    """
    try:
        service = ThemeService(db)
        theme = await service.create_theme_step1(theme_data, current_user)

        return Step1ThemeResponse(
            theme_id=theme.id,
            title=theme.title,
            slug=theme.slug,
            theme_type=theme.theme_type.value,
            vendor_id=theme.vendor_id,
            status=theme.status.value,
            current_step=1,
            wizard_completeness=theme.wizard_completeness,
            created_by_user_id=theme.created_by_user_id,
            created_at=theme.created_at.isoformat(),
        )

    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.patch(
    "/{theme_id}/step-1",
    response_model=Step1ThemeResponse,
    summary="Step 1: Update Theme Draft",
    description="Update an existing theme draft with basic details.",
)
@require_permission(THEME_UPDATE)
async def update_theme_step1(
    theme_id: int,
    theme_data: Step1ThemeCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step1ThemeResponse:
    """
    Step 1: Update theme draft with basic details.
    """
    try:
        service = ThemeService(db)
        theme = await service.update_theme_step1(theme_id, theme_data, current_user)

        return Step1ThemeResponse(
            theme_id=theme.id,
            title=theme.title,
            slug=theme.slug,
            theme_type=theme.theme_type.value,
            vendor_id=theme.vendor_id,
            status=theme.status.value,
            current_step=1,
            wizard_completeness=theme.wizard_completeness,
            created_by_user_id=theme.created_by_user_id,
            created_at=theme.created_at.isoformat(),
        )

    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# ============================================================================
# STEP 2: MEDIA UPLOAD
# ============================================================================


@router.post(
    "/{theme_id}/step-2/upload-thumbnail",
    response_model=Step2ThemeResponse,
    summary="Step 2: Upload Thumbnail",
    description="Upload and optimize theme thumbnail image via Cloudinary.",
)
@require_permission(THEME_UPLOAD_MEDIA)
async def upload_theme_thumbnail(
    theme_id: int,
    file: UploadFile = File(..., description="Thumbnail image file"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step2ThemeResponse:
    """
    Upload thumbnail image and update theme.
    """
    try:
        # Upload to Cloudinary
        upload_result = await cloudinary_service.upload_theme_thumbnail(file, theme_id)

        # Update theme with Cloudinary URL
        service = ThemeService(db)
        theme_data = Step2ThemeUpdate(
            thumbnail_image_url=upload_result["url"],
            banner_image_url=None,
            og_image_url=None,
        )
        theme = await service.update_theme_step2(theme_id, theme_data, current_user)

        return Step2ThemeResponse(
            theme_id=theme.id,
            title=theme.title,
            thumbnail_image_url=theme.thumbnail_image_url,
            banner_image_url=theme.banner_image_url,
            og_image_url=theme.og_image_url,
            status=theme.status.value,
            current_step=2,
            wizard_completeness=theme.wizard_completeness,
        )

    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.delete(
    "/{theme_id}/step-2/upload-thumbnail",
    response_model=Step2ThemeResponse,
    summary="Step 2: Delete Theme Thumbnail",
    description="""
    Delete theme thumbnail image.
    
    This endpoint:
    - Removes thumbnail_image_url from theme
    - Deletes image from Cloudinary CDN
    - Sets wizard_completeness["step_2"] = False (step becomes incomplete)
    - Requires THEME_UPDATE permission
    
    **Super Admin Bypass**: Super admins can delete any theme thumbnail.
    
    **Use Case**: When user wants to replace or remove thumbnail completely.
    After deletion, user can upload a new thumbnail via POST endpoint.
    """,
)
@require_permission(THEME_UPDATE)
async def delete_theme_thumbnail(
    theme_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step2ThemeResponse:
    """
    Delete theme thumbnail image.
    """
    try:
        service = ThemeService(db)
        theme = await service.delete_theme_thumbnail(theme_id, current_user)

        return Step2ThemeResponse(
            theme_id=theme.id,
            title=theme.title,
            thumbnail_image_url=theme.thumbnail_image_url,
            banner_image_url=theme.banner_image_url,
            og_image_url=theme.og_image_url,
            status=theme.status.value,
            current_step=2,
            wizard_completeness=theme.wizard_completeness,
        )

    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# ============================================================================
# STEP 3: PRODUCT MAPPING
# ============================================================================


@router.post(
    "/{theme_id}/step-3",
    response_model=Step3ThemeResponse,
    summary="Step 3: Map Products",
    description="Associate published products with theme and define display order.",
)
@require_permission(THEME_UPDATE)
async def update_theme_step3(
    theme_id: int,
    mapping_data: Step3ProductMapping,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step3ThemeResponse:
    """
    Step 3: Map products to theme.
    """
    try:
        service = ThemeService(db)
        theme, product_details = await service.update_theme_step3(
            theme_id, mapping_data, current_user
        )

        # Convert to response objects
        products = [MappedProductInfo(**p) for p in product_details]

        return Step3ThemeResponse(
            theme_id=theme.id,
            title=theme.title,
            mapped_products_count=len(products),
            products=products,
            status=theme.status.value,
            current_step=3,
            wizard_completeness=theme.wizard_completeness,
            warnings=[],
        )

    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# ============================================================================
# GET THEME PROGRESS
# ============================================================================


@router.get(
    "/{theme_id}/progress",
    response_model=ThemeStepProgress,
    summary="Get Theme Creation Progress",
    description="""
    Get current progress of theme creation workflow.
    
    Returns:
    - Current step number
    - Wizard completeness status
    - Next recommended action
    - Validation errors (if attempting to publish)
    """,
)
@require_permission(THEME_READ)
async def get_theme_progress(
    theme_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> ThemeStepProgress:
    """
    Get theme creation progress.
    """
    try:
        service = ThemeService(db)
        progress = await service.get_theme_progress(theme_id, current_user)

        # Run validation to get errors
        theme = await get_theme_by_id(db, theme_id, ["theme_products"])
        validation = await ThemePublishValidator.validate_theme(db, theme)

        return ThemeStepProgress(
            theme_id=progress["theme_id"],
            title=progress["title"],
            status=progress["status"],
            current_step=progress["current_step"],
            wizard_completeness=progress["wizard_completeness"],
            validation_errors=validation.errors,
            can_publish=validation.can_publish,
            next_action=progress["next_action"],
        )

    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))


# ============================================================================
# PUBLISH VALIDATION
# ============================================================================


@router.get(
    "/{theme_id}/validate-publish",
    response_model=PublishValidationResponse,
    summary="Validate Theme Before Publishing",
    description="""
    Check if theme is ready to publish without changing state.
    
    Performs comprehensive validation:
    - Step 1: Basic details complete
    - Step 2: Thumbnail image present
    - Step 3: At least 1 product mapped
    - Products: All mapped products are PUBLISHED
    - Stock: At least 1 product in stock
    - Campaign: Valid date range if campaign theme
    
    Returns structured validation result with errors and warnings.
    Does not modify theme state.
    """,
)
@require_permission(THEME_READ)
async def validate_theme_for_publish(
    theme_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> PublishValidationResponse:
    """
    Validate theme readiness for publishing.
    """
    # Get theme with products
    theme = await get_theme_by_id(db, theme_id, ["theme_products"])

    # Check user can publish this theme
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_publish_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to publish this theme",
        )

    # Run validation
    validation = await ThemePublishValidator.validate_theme(db, theme)

    return validation


# ============================================================================
# PUBLISH THEME
# ============================================================================


@router.post(
    "/{theme_id}/publish",
    response_model=ThemePublishResponse,
    summary="Publish Theme",
    description="""
    Publish a theme to make it visible in catalog.
    
    Prerequisites:
    - All 3 wizard steps must be complete
    - Theme must pass validation checks
    - User must have publish permission
    
    On Success:
    - Status: DRAFT → PUBLISHED
    - Sets published_at timestamp
    - Creates state history record
    - Theme becomes visible to customers (subject to visibility rules)
    
    On Failure:
    - Returns 400 with detailed validation errors
    - Theme remains in DRAFT state
    """,
)
@require_permission(THEME_PUBLISH)
async def publish_theme(
    theme_id: int,
    publish_data: ThemePublishRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> ThemePublishResponse:
    """
    Publish theme after validation.
    """
    # Get theme with products
    theme = await get_theme_by_id(db, theme_id, ["theme_products"])

    # Check permission
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_publish_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to publish this theme",
        )

    # Validate theme is ready
    validation = await ThemePublishValidator.validate_theme(db, theme)

    if not validation.is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "message": "Theme validation failed",
                "errors": [
                    {"field": error.field, "message": error.message, "code": error.code}
                    for error in validation.errors
                ],
            },
        )

    # Update theme status
    old_status = theme.status
    theme.status = ThemeStatus.PUBLISHED
    publish_time = datetime.utcnow()
    theme.published_at = publish_time

    # Create state history
    from app.themes.models import ThemeStateHistory

    history = ThemeStateHistory(
        theme_id=theme.id,
        from_status=old_status,
        to_status=ThemeStatus.PUBLISHED,
        changed_by_user_id=current_user.id,
        reason=publish_data.reason or "Published via admin workflow",
    )
    db.add(history)

    await db.commit()
    await db.refresh(theme)

    return ThemePublishResponse(
        theme_id=theme.id,
        title=theme.title,
        status=theme.status.value,
        published_at=publish_time.isoformat(),
        published_by_user_id=current_user.id,
        validation_passed=True,
        message="Theme published successfully",
    )


# ============================================================================
# ADMIN THEME LISTING
# ============================================================================


@router.get(
    "/",
    response_model=AdminThemeListResponse,
    summary="List All Themes (Admin)",
    description="""
    List all themes with admin-specific details.
    
    Shows:
    - Draft and published themes
    - Wizard completion status
    - Product count
    - Creation/publish timestamps
    
    Filters:
    - status: Filter by theme status
    - theme_type: Filter by theme type
    - vendor_id: Filter by vendor (for multi-tenant)
    - is_featured: Filter featured themes
    """,
)
@require_permission(THEME_READ)
async def list_admin_themes(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status_filter: Optional[ThemeStatus] = None,
    theme_type: Optional[ThemeType] = None,
    vendor_id: Optional[int] = None,
    is_featured: Optional[bool] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> AdminThemeListResponse:
    """
    List themes for admin with filtering.
    """
    # Build base query
    visibility_service = ThemeVisibilityService()
    stmt = visibility_service.get_visible_themes_stmt(current_user, status_filter)

    # Apply additional filters
    if theme_type:
        stmt = stmt.where(Theme.theme_type == theme_type)
    if vendor_id:
        stmt = stmt.where(Theme.vendor_id == vendor_id)
    if is_featured is not None:
        stmt = stmt.where(Theme.is_featured == is_featured)

    # Get total count
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total_result = await db.execute(count_stmt)
    total = total_result.scalar() or 0

    # Paginate and eager load products count
    stmt = (
        stmt.options(selectinload(Theme.theme_products))
        .order_by(Theme.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    result = await db.execute(stmt)
    themes = list(result.scalars().all())

    # Build response items
    theme_items = []
    for theme in themes:
        theme_items.append(
            AdminThemeListItem(
                id=theme.id,
                title=theme.title,
                slug=theme.slug,
                theme_type=theme.theme_type.value,
                vendor_id=theme.vendor_id,
                status=theme.status.value,
                is_featured=theme.is_featured,
                thumbnail_image_url=theme.thumbnail_image_url,
                products_count=len(theme.theme_products),
                wizard_completeness=theme.wizard_completeness,
                created_at=theme.created_at.isoformat(),
                published_at=(
                    theme.published_at.isoformat() if theme.published_at else None
                ),
            )
        )

    return AdminThemeListResponse(
        themes=theme_items,
        total=total,
        page=page,
        page_size=page_size,
    )


# ============================================================================
# GET THEME DETAILS (Admin View)
# ============================================================================


@router.get(
    "/{theme_id}",
    summary="Get Theme Details (Admin)",
    description="""
    Get full theme details for admin editing.
    
    Returns:
    - All theme fields
    - Mapped products with details
    - Wizard completion status
    - Validation errors (if any)
    """,
)
@require_permission(THEME_READ)
async def get_theme_details_admin(
    theme_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get theme details for admin.
    """
    # Get theme with relationships
    theme = await get_theme_by_id(db, theme_id, ["theme_products"])

    # Check permission
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_view_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this theme",
        )

    # Eager load products
    stmt = (
        select(ThemeProduct)
        .options(selectinload(ThemeProduct.product))
        .where(ThemeProduct.theme_id == theme_id)
        .order_by(ThemeProduct.display_order)
    )
    result = await db.execute(stmt)
    theme_products = list(result.scalars().all())

    # Build product list
    products = [
        MappedProductInfo(
            product_id=tp.product.id,
            product_name=tp.product.name,
            sku=tp.product.sku,
            base_price=tp.product.base_price,
            status=tp.product.status.value,
            display_order=tp.display_order,
        )
        for tp in theme_products
    ]

    # Run validation
    validation = await ThemePublishValidator.validate_theme(db, theme)

    return {
        "id": theme.id,
        "title": theme.title,
        "slug": theme.slug,
        "description": theme.description,
        "theme_type": theme.theme_type.value,
        "vendor_id": theme.vendor_id,
        "status": theme.status.value,
        "visibility": theme.visibility.value,
        "thumbnail_image_url": theme.thumbnail_image_url,
        "banner_image_url": theme.banner_image_url,
        "og_image_url": theme.og_image_url,
        "meta_description": theme.meta_description,
        "meta_keywords": theme.meta_keywords,
        "key_features": theme.key_features or [],
        "is_featured": theme.is_featured,
        "campaign_start_date": (
            theme.campaign_start_date.isoformat() if theme.campaign_start_date else None
        ),
        "campaign_end_date": (
            theme.campaign_end_date.isoformat() if theme.campaign_end_date else None
        ),
        "wizard_completeness": theme.wizard_completeness,
        "products": products,
        "products_count": len(products),
        "created_at": theme.created_at.isoformat(),
        "updated_at": theme.updated_at.isoformat(),
        "published_at": theme.published_at.isoformat() if theme.published_at else None,
        "validation": {
            "is_valid": validation.is_valid,
            "errors": [
                {"field": e.field, "message": e.message, "code": e.code}
                for e in validation.errors
            ],
            "warnings": validation.warnings,
            "can_publish": validation.can_publish,
        },
    }


# ============================================================================
# UNPUBLISH THEME (Allow Editing)
# ============================================================================


@router.post(
    "/{theme_id}/unpublish",
    summary="Unpublish Theme",
    description="""
    Unpublish a theme to allow editing.
    
    Workflow:
    1. Admin wants to edit published theme
    2. Admin unpublishes theme (PUBLISHED → DRAFT)
    3. Admin makes changes (Steps 1-3)
    4. Admin re-publishes (DRAFT → PUBLISHED)
    
    This ensures published themes are immutable unless explicitly unpublished.
    """,
)
@require_permission(THEME_PUBLISH)
async def unpublish_theme(
    theme_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Unpublish theme to allow editing.
    """
    theme = await get_theme_by_id(db, theme_id)

    # Check permission
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_edit_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to unpublish this theme",
        )

    if theme.status != ThemeStatus.PUBLISHED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Theme is not published (current status: {theme.status.value})",
        )

    # Update status
    old_status = theme.status
    theme.status = ThemeStatus.DRAFT

    # Create state history
    from app.themes.models import ThemeStateHistory

    history = ThemeStateHistory(
        theme_id=theme.id,
        from_status=old_status,
        to_status=ThemeStatus.DRAFT,
        changed_by_user_id=current_user.id,
        reason="Unpublished for editing",
    )
    db.add(history)

    await db.commit()
    await db.refresh(theme)

    return {
        "theme_id": theme.id,
        "status": theme.status.value,
        "message": "Theme unpublished successfully. You can now edit and re-publish.",
    }


# ============================================================================
# DELETE DRAFT THEME
# ============================================================================


@router.delete(
    "/{theme_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Draft Theme",
    description="""
    Delete a draft theme.
    
    Rules:
    - Can only delete DRAFT themes
    - Cannot delete PUBLISHED themes (unpublish first, then archive)
    - Cascade deletes theme_products and state_history
    """,
)
@require_permission(THEME_DELETE)
async def delete_draft_theme(
    theme_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Delete draft theme.
    """
    theme = await get_theme_by_id(db, theme_id)

    # Check permission
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_delete_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this theme",
        )

    # Only allow deleting DRAFT themes
    if theme.status != ThemeStatus.DRAFT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete {theme.status.value} theme. Only DRAFT themes can be deleted.",
        )

    await db.delete(theme)
    await db.commit()

    return None  # 204 No Content
