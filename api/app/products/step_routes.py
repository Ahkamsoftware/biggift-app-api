# """
# Step-Based Product Creation Routes

# ⚠️ DEPRECATED ⚠️
# This file contains VENDOR-BASED step routes which are deprecated.
# Use admin_step_routes.py instead for admin-based product creation.

# All endpoints in this file should return appropriate deprecation notices.
# File will be removed in a future version.

# Legacy endpoints for backward compatibility only.
# """

# from typing import List, Optional
# from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Request
# from sqlalchemy.ext.asyncio import AsyncSession
# from sqlalchemy import select, and_
# from sqlalchemy.orm import selectinload
# from datetime import datetime

# from app.core.db import get_session
# from app.auth.dependencies import get_current_active_user
# from app.core.tenant_context import require_tenant_context, TenantContext
# from app.users.models import User
# from app.products.models import (
#     Product,
#     ProductVariant,
#     ProductImage,
#     Category,
#     Subcategory,
# )
# from app.products.enums import ProductStatus
# from app.products.step_schemas import (
#     Step1ProductCreate,
#     Step1ProductResponse,
#     Step2ProductUpdate,
#     Step2ProductResponse,
#     Step3ImageReorderRequest,
#     Step3SetPrimaryImageRequest,
#     Step3ProductResponse,
#     ImageUploadResponse,
#     Step4BrandingAreasRequest,
#     Step4ProductResponse,
#     BrandingAreaResponse,
#     ProductPublishRequest,
#     ProductPublishResponse,
#     CompleteProductResponse,
#     PublishValidationResponse,
#     ValidationError,
# )
# from app.products.variant_generation_service import VariantGenerationService
# from app.products.publish_validator import PublishValidator
# from app.products.utils import generate_sku, slugify, ensure_unique_slug
# from app.customizations.models import BrandingArea
# from app.core.media_service import MediaUploadService

# router = APIRouter(prefix="/vendor/products", tags=["Vendor Products - Multi-Step"])
# cloudinary_service = MediaUploadService()


# # ============================================================================
# # HELPER FUNCTIONS
# # ============================================================================


# async def get_product_with_ownership(
#     db: AsyncSession,
#     product_id: int,
#     vendor_id: int,
#     load_relationships: Optional[List[str]] = None,
# ) -> Product:
#     """
#     Fetch product and verify vendor ownership.

#     Raises:
#         HTTPException 404: If product not found
#         HTTPException 403: If vendor doesn't own product
#     """
#     query = select(Product).where(
#         and_(Product.id == product_id, Product.vendor_id == vendor_id)
#     )

#     if load_relationships:
#         for rel in load_relationships:
#             query = query.options(selectinload(getattr(Product, rel)))

#     result = await db.execute(query)
#     product = result.scalar_one_or_none()

#     if not product:
#         # Check if product exists but owned by someone else
#         result = await db.execute(select(Product).where(Product.id == product_id))
#         if result.scalar_one_or_none():
#             raise HTTPException(
#                 status_code=status.HTTP_403_FORBIDDEN,
#                 detail="You don't have permission to access this product",
#             )
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail=f"Product {product_id} not found",
#         )

#     return product


# async def validate_category_subcategory(
#     db: AsyncSession, category_id: int, subcategory_id: int
# ) -> None:
#     """
#     Validate that subcategory belongs to category.

#     Raises:
#         HTTPException 400: If validation fails
#     """
#     result = await db.execute(
#         select(Subcategory).where(
#             and_(
#                 Subcategory.id == subcategory_id, Subcategory.category_id == category_id
#             )
#         )
#     )
#     subcategory = result.scalar_one_or_none()

#     if not subcategory:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail=f"Subcategory {subcategory_id} does not belong to category {category_id}",
#         )


# # ============================================================================
# # STEP 1: BASIC DETAILS
# # ============================================================================


# @router.post(
#     "/step-1",
#     response_model=Step1ProductResponse,
#     status_code=status.HTTP_201_CREATED,
#     summary="Step 1: Create Product Draft with Basic Details",
#     description="""
#     Create a new product draft with basic information and initial variants.

#     This endpoint:
#     - Creates product with DRAFT status
#     - Auto-generates SKU and slug
#     - Validates category/subcategory relationship
#     - Validates selected option values against subcategory
#     - Generates variants from selected option values
#     - Prevents duplicate variant combinations
#     """,
# )
# async def create_product_step1(
#     product_data: Step1ProductCreate,
#     current_user: User = Depends(get_current_active_user),
#     tenant: TenantContext = Depends(require_tenant_context),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Step 1: Create product draft with basic details and variants.
#     """
#     try:
#         # Validate category/subcategory relationship
#         await validate_category_subcategory(
#             db, product_data.category_id, product_data.subcategory_id
#         )

#         # Generate SKU
#         sku = await generate_sku(db, tenant.vendor_id)

#         # Generate slug
#         base_slug = slugify(product_data.product_name)
#         slug = await ensure_unique_slug(db, base_slug)

#         # Create product
#         product = Product(
#             vendor_id=tenant.vendor_id,
#             product_name=product_data.product_name,
#             sku=sku,
#             slug=slug,
#             category_id=product_data.category_id,
#             subcategory_id=product_data.subcategory_id,
#             brand=product_data.brand,
#             base_price=product_data.base_price,
#             compare_price=product_data.compare_price,
#             gst_percentage=product_data.gst_percentage,
#             stock=product_data.stock,
#             status=ProductStatus.DRAFT,
#             current_step=1,
#             meta_title=product_data.product_name,  # Default meta title
#             is_customizable=False,  # Will be set in Step 4 if needed
#         )

#         db.add(product)
#         await db.flush()  # Get product.id

#         # Generate variants from selected option values
#         variants = await VariantGenerationService.generate_variants(
#             db=db,
#             product=product,
#             option_value_ids=product_data.selected_option_value_ids,
#             initial_stock=product_data.stock,
#             price_override=None,  # Use base_price
#         )

#         await db.commit()

#         # Reload with relationships
#         await db.refresh(product, ["variants"])

#         return Step1ProductResponse(
#             id=product.id,
#             product_name=product.product_name,
#             slug=product.slug,
#             category_id=product.category_id,
#             subcategory_id=product.subcategory_id,
#             brand=product.brand,
#             base_price=product.base_price,
#             compare_price=product.compare_price,
#             gst_percentage=product.gst_percentage,
#             stock=product.stock,
#             status=product.status.value,
#             current_step=product.current_step,
#             created_by_admin_id=product.created_by_admin_id,
#             variants_count=len(variants),
#             product_visibility=product.product_visibility.value,
#             curated_vendors_count=0,
#             created_at=product.created_at.isoformat(),
#         )

#     except HTTPException:
#         await db.rollback()
#         raise
#     except Exception as e:
#         await db.rollback()
#         raise HTTPException(
#             status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#             detail=f"Failed to create product: {str(e)}",
#         )


# # ============================================================================
# # STEP 2: DESCRIPTION & SEO
# # ============================================================================


# @router.put(
#     "/{product_id}/step-2",
#     response_model=Step2ProductResponse,
#     summary="Step 2: Update Description & SEO",
#     description="""
#     Update product description and SEO metadata.

#     This endpoint:
#     - Updates only Step 2 fields
#     - Does not modify Step 1 data
#     - Validates description length
#     - Allows draft save with partial data
#     - Requires product ownership
#     """,
# )
# async def update_product_step2(
#     product_id: int,
#     product_data: Step2ProductUpdate,
#     current_user: User = Depends(get_current_active_user),
#     tenant: TenantContext = Depends(require_tenant_context),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Step 2: Update description and SEO fields.
#     """
#     try:
#         # Get product with ownership validation
#         product = await get_product_with_ownership(db, product_id, tenant.vendor_id)

#         # Prevent editing if product is ACTIVE (unless admin)
#         if product.status == ProductStatus.PUBLISHED:
#             raise HTTPException(
#                 status_code=status.HTTP_400_BAD_REQUEST,
#                 detail="Cannot edit published product. Unpublish first.",
#             )

#         # Update Step 2 fields only
#         product.short_description = product_data.short_description
#         product.full_description = product_data.full_description
#         product.meta_title = product_data.meta_title or product.product_name
#         product.meta_description = product_data.meta_description
#         product.specifications = product_data.specifications or {}

#         # Update current step if progressing
#         if product.current_step < 2:
#             product.current_step = 2

#         await db.commit()
#         await db.refresh(product)

#         return Step2ProductResponse(
#             id=product.id,
#             product_name=product.product_name,
#             short_description=product.short_description,
#             full_description=product.full_description,
#             meta_title=product.meta_title,
#             meta_description=product.meta_description,
#             specifications=product.specifications,
#             status=product.status.value,
#             current_step=product.current_step,
#         )

#     except HTTPException:
#         await db.rollback()
#         raise
#     except Exception as e:
#         await db.rollback()
#         raise HTTPException(
#             status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#             detail=f"Failed to update product: {str(e)}",
#         )


# # ============================================================================
# # STEP 3: IMAGES & MEDIA
# # ============================================================================


# @router.post(
#     "/{product_id}/step-3/upload",
#     response_model=List[ImageUploadResponse],
#     summary="Step 3: Upload Product Images",
#     description="""
#     Upload product images with validation.

#     Validates:
#     - File type (JPEG, PNG, WebP)
#     - File size (max 5MB per image)
#     - Maximum 10 images per upload
#     - Ownership
#     """,
# )
# async def upload_product_images_step3(
#     product_id: int,
#     files: List[UploadFile] = File(..., max_length=10),
#     current_user: User = Depends(get_current_active_user),
#     tenant: TenantContext = Depends(require_tenant_context),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Step 3: Upload product images.
#     """
#     try:
#         # Get product with ownership validation
#         product = await get_product_with_ownership(
#             db, product_id, tenant.vendor_id, load_relationships=["images"]
#         )

#         # Validate file count
#         if len(files) > 10:
#             raise HTTPException(
#                 status_code=status.HTTP_400_BAD_REQUEST,
#                 detail="Maximum 10 images can be uploaded at once",
#             )

#         # Validate each file
#         ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
#         MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB

#         uploaded_images = []

#         for file in files:
#             # Validate content type
#             if file.content_type not in ALLOWED_TYPES:
#                 raise HTTPException(
#                     status_code=status.HTTP_400_BAD_REQUEST,
#                     detail=f"Invalid file type: {file.content_type}. Allowed: JPEG, PNG, WebP",
#                 )

#             # Read and validate size
#             content = await file.read()
#             if len(content) > MAX_FILE_SIZE:
#                 raise HTTPException(
#                     status_code=status.HTTP_400_BAD_REQUEST,
#                     detail=f"File {file.filename} exceeds 5MB size limit",
#                 )

#             # Reset file pointer
#             await file.seek(0)

#             # Upload to Cloudinary
#             upload_result = await cloudinary_service.upload_product_image(
#                 file, product_id
#             )

#             # Create database record
#             display_order = len(product.images)
#             is_primary = len(product.images) == 0  # First image is primary

#             product_image = ProductImage(
#                 product_id=product_id,
#                 image_url=upload_result["url"],
#                 thumbnail_url=upload_result["thumbnail_url"],
#                 display_order=display_order,
#                 is_primary=is_primary,
#                 alt_text=product.product_name,
#             )

#             db.add(product_image)
#             uploaded_images.append(product_image)

#         # Update current step
#         if product.current_step < 3:
#             product.current_step = 3

#         await db.commit()

#         # Refresh to get IDs
#         for img in uploaded_images:
#             await db.refresh(img)

#         return [
#             ImageUploadResponse(
#                 id=img.id,
#                 image_url=img.image_url,
#                 thumbnail_url=img.thumbnail_url,
#                 display_order=img.display_order,
#                 is_primary=img.is_primary,
#                 file_size=0,  # Would need to store this
#                 width=0,  # Would need to extract from Cloudinary response
#                 height=0,
#             )
#             for img in uploaded_images
#         ]

#     except HTTPException:
#         await db.rollback()
#         raise
#     except Exception as e:
#         await db.rollback()
#         raise HTTPException(
#             status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#             detail=f"Failed to upload images: {str(e)}",
#         )


# @router.put(
#     "/{product_id}/step-3/set-primary",
#     summary="Step 3: Set Primary Image",
#     description="Set a specific image as the primary product image",
# )
# async def set_primary_image_step3(
#     product_id: int,
#     request_data: Step3SetPrimaryImageRequest,
#     current_user: User = Depends(get_current_active_user),
#     tenant: TenantContext = Depends(require_tenant_context),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Step 3: Set primary image.
#     """
#     try:
#         # Get product with ownership validation
#         product = await get_product_with_ownership(
#             db, product_id, tenant.vendor_id, load_relationships=["images"]
#         )

#         # Find target image
#         target_image = None
#         for img in product.images:
#             if img.id == request_data.image_id:
#                 target_image = img
#                 img.is_primary = True
#             else:
#                 img.is_primary = False

#         if not target_image:
#             raise HTTPException(
#                 status_code=status.HTTP_404_NOT_FOUND,
#                 detail=f"Image {request_data.image_id} not found for this product",
#             )

#         await db.commit()

#         return {"message": "Primary image updated successfully"}

#     except HTTPException:
#         await db.rollback()
#         raise
#     except Exception as e:
#         await db.rollback()
#         raise HTTPException(
#             status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#             detail=f"Failed to set primary image: {str(e)}",
#         )


# @router.put(
#     "/{product_id}/step-3/reorder",
#     summary="Step 3: Re order Images",
#     description="Change the display order of product images",
# )
# async def reorder_images_step3(
#     product_id: int,
#     request_data: Step3ImageReorderRequest,
#     current_user: User = Depends(get_current_active_user),
#     tenant: TenantContext = Depends(require_tenant_context),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Step 3: Reorder images.
#     """
#     try:
#         # Get product with ownership validation
#         product = await get_product_with_ownership(
#             db, product_id, tenant.vendor_id, load_relationships=["images"]
#         )

#         # Update display orders
#         for order_data in request_data.image_orders:
#             image_id = order_data["image_id"]
#             new_order = order_data["display_order"]

#             for img in product.images:
#                 if img.id == image_id:
#                     img.display_order = new_order
#                     break

#         await db.commit()

#         return {"message": "Image order updated successfully"}

#     except HTTPException:
#         await db.rollback()
#         raise
#     except Exception as e:
#         await db.rollback()
#         raise HTTPException(
#             status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#             detail=f"Failed to reorder images: {str(e)}",
#         )


# # ============================================================================
# # STEP 4: BRANDING AREAS
# # ============================================================================


# @router.put(
#     "/{product_id}/step-4",
#     response_model=Step4ProductResponse,
#     summary="Step 4: Save Branding Areas",
#     description="""
#     Define branding/customization areas for the product.

#     This endpoint:
#     - Replaces existing branding areas
#     - Validates ownership
#     - Marks product as customizable if areas are defined
#     - Completes Step 4
#     """,
# )
# async def save_branding_areas_step4(
#     product_id: int,
#     request_data: Step4BrandingAreasRequest,
#     current_user: User = Depends(get_current_active_user),
#     tenant: TenantContext = Depends(require_tenant_context),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Step 4: Save branding areas.
#     """
#     try:
#         # Get product with ownership validation
#         product = await get_product_with_ownership(
#             db, product_id, tenant.vendor_id, load_relationships=["branding_areas"]
#         )

#         # Delete existing branding areas
#         for existing_area in product.branding_areas:
#             await db.delete(existing_area)

#         # Create new branding areas
#         for area_data in request_data.branding_areas:
#             branding_area = BrandingArea(
#                 product_id=product_id,
#                 area_identifier=slugify(area_data.area_name),
#                 area_display_name=area_data.area_name,
#                 area_description=area_data.notes,
#                 max_width=float(area_data.max_width) if area_data.max_width else None,
#                 max_height=(
#                     float(area_data.max_height) if area_data.max_height else None
#                 ),
#                 allowed_content_type="BOTH",  # Allow both logo and text
#                 price_impact_type="FREE",  # Default to free
#             )
#             db.add(branding_area)

#         # Mark product as customizable
#         product.is_customizable = len(request_data.branding_areas) > 0

#         # Update current step
#         if product.current_step < 4:
#             product.current_step = 4

#         await db.commit()
#         await db.refresh(product, ["branding_areas"])

#         return Step4ProductResponse(
#             id=product.id,
#             product_name=product.product_name,
#             branding_areas=[
#                 BrandingAreaResponse(
#                     id=area.id,
#                     area_name=area.area_display_name,
#                     max_width=area.max_width,
#                     max_height=area.max_height,
#                     notes=area.area_description,
#                 )
#                 for area in product.branding_areas
#             ],
#             status=product.status.value,
#             current_step=product.current_step,
#         )

#     except HTTPException:
#         await db.rollback()
#         raise
#     except Exception as e:
#         await db.rollback()
#         raise HTTPException(
#             status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#             detail=f"Failed to save branding areas: {str(e)}",
#         )


# # ============================================================================
# # PUBLISH
# # ============================================================================


# @router.post(
#     "/{product_id}/publish",
#     response_model=ProductPublishResponse,
#     summary="Publish Product",
#     description="""
#     Publish product from DRAFT to ACTIVE status.

#     Validates:
#     - All required steps completed
#     - Product has images
#     - Product has variants
#     - All pricing valid
#     - Ownership

#     Only the vendor who owns the product can publish.
#     """,
# )
# async def publish_product(
#     product_id: int,
#     current_user: User = Depends(get_current_active_user),
#     tenant: TenantContext = Depends(require_tenant_context),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Publish product to ACTIVE status.
#     """
#     try:
#         # Get product with all relationships
#         product = await get_product_with_ownership(
#             db,
#             product_id,
#             tenant.vendor_id,
#             load_relationships=["variants", "images", "branding_areas", "subcategory"],
#         )

#         # Check current status
#         if product.status == ProductStatus.PUBLISHED:
#             raise HTTPException(
#                 status_code=status.HTTP_400_BAD_REQUEST,
#                 detail="Product is already published",
#             )

#         # Run comprehensive validation
#         validation_result = await PublishValidator.validate_product(db, product)

#         if not validation_result.is_valid:
#             return validation_result

#         # Publish product
#         product.status = ProductStatus.PUBLISHED
#         product.published_at = datetime.utcnow()

#         await db.commit()
#         await db.refresh(product)

#         return ProductPublishResponse(
#             id=product.id,
#             product_name=product.product_name,
#             slug=product.slug,
#             status=product.status.value,
#             published_at=product.published_at.isoformat(),
#             message="Product published successfully",
#         )

#     except HTTPException:
#         await db.rollback()
#         raise
#     except Exception as e:
#         await db.rollback()
#         raise HTTPException(
#             status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#             detail=f"Failed to publish product: {str(e)}",
#         )


# # ============================================================================
# # GET PRODUCT (All Steps)
# # ============================================================================


# @router.get(
#     "/{product_id}",
#     response_model=CompleteProductResponse,
#     summary="Get Complete Product Details",
#     description="Fetch complete product details including all steps",
# )
# async def get_product_details(
#     product_id: int,
#     current_user: User = Depends(get_current_active_user),
#     tenant: TenantContext = Depends(require_tenant_context),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Get complete product details.
#     """
#     # Get product with all relationships
#     product = await get_product_with_ownership(
#         db,
#         product_id,
#         tenant.vendor_id,
#         load_relationships=["variants", "images", "branding_areas"],
#     )

#     # Build response (implementation depends on your ORM mapping)
#     # This is a placeholder - adjust based on your actual models
#     return CompleteProductResponse.from_orm(product)
