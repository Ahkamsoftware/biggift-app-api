"""
Product Options Routes

API endpoints for managing dynamic product options system.
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import require_permission
from app.core.permissions import PRODUCT_CREATE, PRODUCT_UPDATE
from app.users.models import User

from app.products.options_service import ProductOptionsService
from app.products.options_schemas import (
    ProductOptionCreate,
    ProductOptionRead,
    ProductOptionValueCreate,
    ProductOptionValueRead,
    SubcategoryOptionCreate,
    SubcategoryOptionRead,
    SubcategoryOptionsResponse,
    BulkAddOptionValuesRequest,
)
from app.products.options_models import ProductOption

admin_router = APIRouter(prefix="/products/options", tags=["ADMIN - PRODUCT OPTIONS"])
public_router = APIRouter(prefix="/products/options", tags=["PUBLIC - PRODUCTS"])


# ============================================================================
# Admin: ProductOption Management
# ============================================================================

@admin_router.post(
    "",
    response_model=ProductOptionRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create product option"
)
@require_permission(PRODUCT_CREATE)
async def create_option(
    request: Request,
    option_data: ProductOptionCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Create a new product option (e.g., Size, Color, Material).
    
    **Permissions**: Platform ADMIN only (PRODUCT_CREATE)
    """
    option = await ProductOptionsService.create_option(db, option_data)
    return option


@admin_router.get(
    "",
    response_model=List[ProductOptionRead],
    summary="List all product options"
)
@require_permission(PRODUCT_CREATE)
async def list_options(
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get all product options with their values.
    
    **Permissions**: Platform ADMIN only
    """
    options = await ProductOptionsService.get_all_options(db)
    return options


@admin_router.get(
    "/{option_id}",
    response_model=ProductOptionRead,
    summary="Get product option details"
)
@require_permission(PRODUCT_CREATE)
async def get_option(
    request: Request,
    option_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get specific product option with its values.
    
    **Permissions**: Platform ADMIN only
    """
    option = await ProductOptionsService.get_option_by_id(db, option_id)
    
    if not option:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Option with id {option_id} not found"
        )
    
    return option


@admin_router.delete(
    "/{option_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete product option"
)
@require_permission(PRODUCT_UPDATE)
async def delete_option(
    request: Request,
    option_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Delete a product option.
    
    **Permissions**: Platform ADMIN only
    """
    success = await ProductOptionsService.delete_option(db, option_id)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Option with id {option_id} not found"
        )


# ============================================================================
# Admin: ProductOptionValue Management
# ============================================================================

@admin_router.get(
    "/{option_id}/values",
    response_model=List[ProductOptionValueRead],
    summary="List values for option"
)
@require_permission(PRODUCT_CREATE)
async def list_option_values(
    request: Request,
    option_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get all values for a specific product option.

    **Permissions**: Platform ADMIN only
    """
    option = await ProductOptionsService.get_option_by_id(db, option_id)

    if not option:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Option with id {option_id} not found"
        )

    return option.values


@admin_router.post(
    "/{option_id}/values",
    response_model=ProductOptionValueRead,
    status_code=status.HTTP_201_CREATED,
    summary="Add value to option"
)
@require_permission(PRODUCT_CREATE)
async def add_option_value(
    request: Request,
    option_id: int,
    value_data: ProductOptionValueCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Add a new value to an existing option.
    
    **Permissions**: Platform ADMIN only
    """
    value = await ProductOptionsService.add_option_value(db, option_id, value_data)
    return value


@admin_router.post(
    "/{option_id}/values/bulk",
    response_model=List[ProductOptionValueRead],
    status_code=status.HTTP_201_CREATED,
    summary="Bulk add values to option"
)
@require_permission(PRODUCT_CREATE)
async def bulk_add_option_values(
    request: Request,
    option_id: int,
    bulk_data: BulkAddOptionValuesRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Bulk add multiple values to an option at once.
    
    **Permissions**: Platform ADMIN only
    """
    values = await ProductOptionsService.bulk_add_option_values(
        db, option_id, bulk_data.values
    )
    return values


@admin_router.delete(
    "/values/{value_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete option value"
)
@require_permission(PRODUCT_UPDATE)
async def delete_option_value(
    request: Request,
    value_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Delete an option value.
    
    **Permissions**: Platform ADMIN only
    """
    success = await ProductOptionsService.delete_option_value(db, value_id)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Option value with id {value_id} not found"
        )


# ============================================================================
# Admin: SubcategoryOption Management
# ============================================================================

@admin_router.post(
    "/subcategories/{subcategory_id}/attach",
    response_model=SubcategoryOptionRead,
    status_code=status.HTTP_201_CREATED,
    summary="Attach option to subcategory"
)
@require_permission(PRODUCT_CREATE)
async def attach_option_to_subcategory(
    request: Request,
    subcategory_id: int,
    option_data: SubcategoryOptionCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Attach an option to a subcategory.
    
    **Permissions**: Platform ADMIN only
    """
    subcategory_option = await ProductOptionsService.attach_option_to_subcategory(
        db, subcategory_id, option_data
    )
    
    # Reload with relationships for response
    await db.refresh(subcategory_option, ["option"])
    await db.refresh(subcategory_option.option, ["values"])
    
    return subcategory_option


@admin_router.delete(
    "/subcategories/{subcategory_id}/options/{option_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Detach option from subcategory"
)
@require_permission(PRODUCT_UPDATE)
async def detach_option_from_subcategory(
    request: Request,
    subcategory_id: int,
    option_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Remove an option from a subcategory.
    
    **Permissions**: Platform ADMIN only
    """
    success = await ProductOptionsService.detach_option_from_subcategory(
        db, subcategory_id, option_id
    )
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Option {option_id} not found in subcategory {subcategory_id}"
        )


@admin_router.get(
    "/subcategories/{subcategory_id}/admin-view",
    response_model=List[SubcategoryOptionRead],
    summary="Get subcategory options (admin)"
)
@require_permission(PRODUCT_CREATE)
async def get_subcategory_options_admin(
    request: Request,
    subcategory_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get all options configured for a subcategory (admin view).
    
    **Permissions**: Platform ADMIN only
    """
    options = await ProductOptionsService.get_subcategory_options(db, subcategory_id)
    return options


# ============================================================================
# Public/Vendor: Get Available Options
# ============================================================================

@public_router.get(
    "/subcategories/{subcategory_id}",
    response_model=SubcategoryOptionsResponse,
    summary="Get available options for subcategory (public)"
)
async def get_subcategory_options_public(
    subcategory_id: int,
    db: AsyncSession = Depends(get_session),
):
    """
    Get available product options for a subcategory.
    
    **Public endpoint** - No authentication required.
    """
    return await ProductOptionsService.get_subcategory_options_public(
        db, subcategory_id
    )
