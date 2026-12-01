"""
Category Management Routes
==========================

Admin endpoints for managing product categories and subcategories.
Controls the taxonomy structure of the product catalog.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request, status, File, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.cache import invalidate_cache
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import require_permission
from app.users.models import User
from app.products.admin_service import ProductAdminService
from app.products.schemas import CategoryRead, SubcategoryRead
from app.products.extended_schemas import (
    CategoryCreateRequest,
    CategoryUpdateRequest,
    SubcategoryCreateRequest,
    SubcategoryUpdateRequest,
)
from app.core.permissions import PRODUCT_CREATE, PRODUCT_UPDATE

router = APIRouter(prefix="/categories", tags=["ADMIN - PRODUCT CATEGORIES"])


@router.get("", response_model=List[CategoryRead])
@require_permission(PRODUCT_UPDATE)
async def list_categories(
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    List all categories (Admin view).
    
    Includes both active and inactive categories with their subcategories.
    """
    categories = await ProductAdminService.get_all_categories(db)
    return categories


@router.get("/{category_id}", response_model=CategoryRead)
@require_permission(PRODUCT_UPDATE)
async def get_category(
    category_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get detailed information for a specific category.
    """
    category = await ProductAdminService.get_category_by_id(db, category_id)
    return category


@router.get("/sub/all", response_model=List[SubcategoryRead])
@require_permission(PRODUCT_UPDATE)
async def list_subcategories(
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    List all subcategories (Admin view).
    """
    subcategories = await ProductAdminService.get_all_subcategories(db)
    return subcategories


@router.get("/sub/{subcategory_id}", response_model=SubcategoryRead)
@require_permission(PRODUCT_UPDATE)
async def get_subcategory(
    subcategory_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get detailed information for a specific subcategory.
    """
    subcategory = await ProductAdminService.get_subcategory_by_id(db, subcategory_id)
    return subcategory


@router.post(
    "",
    response_model=CategoryRead,
    status_code=status.HTTP_201_CREATED,
)
@require_permission(PRODUCT_CREATE)
async def create_category(
    category_data: CategoryCreateRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Create new category.
    
    Categories organize the product catalog and appear in the main navigation.
    """
    category_dict = category_data.model_dump()
    category = await ProductAdminService.create_category(db, category_dict)
    return category


@router.patch("/{category_id}", response_model=CategoryRead)
@require_permission(PRODUCT_UPDATE)
async def update_category(
    category_id: int,
    category_data: CategoryUpdateRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Update category details.
    
    Allows partial updates. Only provided fields will be updated.
    """
    update_dict = category_data.model_dump(exclude_unset=True)
    category = await ProductAdminService.update_category(db, category_id, update_dict)
    
    # Invalidate category cache
    await invalidate_cache("products:categories")
    await invalidate_cache("products", key_pattern="browse:*")
    
    return category


@router.delete("/{category_id}")
@require_permission(PRODUCT_UPDATE)
async def delete_category(
    category_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Delete category (soft delete).
    
    Sets is_active=False. Category remains in database but hidden from public.
    """
    success = await ProductAdminService.delete_category(db, category_id)
    
    # Invalidate category cache
    await invalidate_cache("products:categories")
    await invalidate_cache("products", key_pattern="browse:*")
    
    return {"message": "Category deleted successfully."}


@router.post(
    "/sub",
    response_model=SubcategoryRead,
    status_code=status.HTTP_201_CREATED,
)
@require_permission(PRODUCT_CREATE)
async def create_subcategory(
    subcategory_data: SubcategoryCreateRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Create new subcategory under a parent category.
    
    Subcategories provide finer-grained product organization.
    """
    subcategory_dict = subcategory_data.model_dump()
    subcategory = await ProductAdminService.create_subcategory(db, subcategory_dict)
    return subcategory


@router.patch("/sub/{subcategory_id}", response_model=SubcategoryRead)
@require_permission(PRODUCT_UPDATE)
async def update_subcategory(
    subcategory_id: int,
    subcategory_data: SubcategoryUpdateRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Update subcategory details.
    
    Allows partial updates. Only provided fields will be updated.
    """
    update_dict = subcategory_data.model_dump(exclude_unset=True)
    subcategory = await ProductAdminService.update_subcategory(
        db, subcategory_id, update_dict
    )
    return subcategory


@router.delete("/sub/{subcategory_id}")
@require_permission(PRODUCT_UPDATE)
async def delete_subcategory(
    subcategory_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Delete subcategory (soft delete).
    
    Sets is_active=False. Subcategory remains in database but hidden from public.
    """
    success = await ProductAdminService.delete_subcategory(db, subcategory_id)
    return {"message": "Subcategory deleted successfully."}


@router.patch("/{category_id}/image", response_model=CategoryRead)
@require_permission(PRODUCT_UPDATE)
async def update_category_image(
    category_id: int,
    image: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Upload and update category image (Admin only).
    
    Requirements:
    - Multipart/form-data with 'image' field.
    - PNG, JPG, JPEG, or WebP format.
    - Max size: 2MB.
    """
    category = await ProductAdminService.update_category_image(
        db=db,
        category_id=category_id,
        image_file=image,
        admin_id=current_user.id
    )
    
    # Invalidate caches
    await invalidate_cache("products:categories")
    await invalidate_cache("products", key_pattern="browse:*")
    
    return category
