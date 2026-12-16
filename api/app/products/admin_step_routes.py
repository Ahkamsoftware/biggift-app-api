"""
Admin Step-Based Product Creation Routes

Production-grade router for admin multi-step product creation workflow.
Implements proper authorization, transaction safety, and validation.

FLOW:
Step 1: Basic Details + Options Selection → Generates Variants
Step 2: Description & SEO
Step 3: Image Upload (General & Color-based)
Step 4: Publish (with validation)
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, delete, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload
from datetime import datetime

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import require_permission
from app.core.permissions import PRODUCT_CREATE, PRODUCT_UPDATE
from app.users.models import User
from app.products.models import (
    Product,
    ProductVariant,
    ProductImage,
    ProductBrandingArea,
    ProductStock,
    StockReservation,
    Category,
    Subcategory,
)
from app.products.enums import ProductStatus
from app.products.step_schemas import (
    Step1ProductCreate,
    Step1ProductResponse,
    Step2ProductUpdate,
    Step2ProductResponse,
    Step3ImageReorderRequest,
    Step3SetPrimaryImageRequest,
    Step3ProductResponse,
    ImageUploadResponse,
    ImageDeleteResponse,
    Step4CustomizationRequest,
    Step4CustomizationResponse,
    Step4CustomizationGetResponse,
    ProductBrandingAreaResponse,
    ProductBrandingAreaDetailResponse,
    ReferenceImageInfo,
    Step4BrandingAreasRequest,
    Step4ProductResponse,
    ProductPublishRequest,
    ProductPublishResponse,
    CompleteProductResponse,
    VariantSummary,
    BrandingAreaResponse,
    PublishValidationResponse,
    ValidationError,
    Step4ValidationResponse,
    ValidationErrorSchema,
    DeleteCustomizationResponse,
    DeleteBrandAreaResponse,
)
from app.products.variant_generation_service import VariantGenerationService
from app.products.publish_validator import PublishValidator
from app.products.image_service import ImageService
from app.products.customization_service import CustomizationService
from app.products.customization_validator_service import CustomizationValidatorService
from app.products.product_visibility_service import ProductVisibilityService
from app.products.utils import generate_sku, slugify, ensure_unique_slug
from app.customizations.models import BrandingArea
from app.core.media_service import MediaUploadService

router = APIRouter(
    prefix="/products/multi-step", tags=["ADMIN - PRODUCTS (MULTI-STEP)"]
)
cloudinary_service = MediaUploadService()


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================


async def get_product_by_admin(
    db: AsyncSession, product_id: int, load_relationships: Optional[List[str]] = None
) -> Product:
    """
    Fetch product for admin access (no ownership check needed).

    Args:
        db: Database session
        product_id: Product ID
        load_relationships: List of relationships to eager load

    Returns:
        Product instance

    Raises:
        HTTPException 404: If product not found
    """
    query = select(Product).where(Product.id == product_id)

    if load_relationships:
        for rel in load_relationships:
            query = query.options(selectinload(getattr(Product, rel)))

    result = await db.execute(query)
    product = result.scalar_one_or_none()

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product {product_id} not found",
        )

    return product


async def _retire_variant(db: AsyncSession, variant: ProductVariant) -> None:
    """
    Remove a variant that is no longer selected in step 1.

    Its stock row, reservations and image links are removed first. If something we must
    not touch still references it (an order, cart, wishlist or theme item), it is kept but
    taken off sale and its combination hash cleared, so it can't clash with the new one.
    """
    try:
        async with db.begin_nested():
            await db.execute(
                delete(StockReservation).where(StockReservation.variant_id == variant.id)
            )
            await db.execute(delete(ProductStock).where(ProductStock.variant_id == variant.id))
            await db.execute(
                update(ProductImage)
                .where(ProductImage.color_variant_id == variant.id)
                .values(color_variant_id=None)
            )
            await db.execute(delete(ProductVariant).where(ProductVariant.id == variant.id))
    except IntegrityError:
        # still referenced elsewhere: keep the row, take it off sale
        await db.execute(
            update(ProductVariant)
            .where(ProductVariant.id == variant.id)
            .values(is_available=False, stock=0, combination_hash=None)
        )
        await db.execute(
            update(ProductStock).where(ProductStock.variant_id == variant.id).values(quantity=0)
        )


async def validate_category_subcategory(
    db: AsyncSession, category_id: int, subcategory_id: int
) -> None:
    """
    Validate that subcategory belongs to category.

    Raises:
        HTTPException 400: If validation fails
    """
    result = await db.execute(
        select(Subcategory).where(
            and_(
                Subcategory.id == subcategory_id, Subcategory.category_id == category_id
            )
        )
    )
    subcategory = result.scalar_one_or_none()

    if not subcategory:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Subcategory {subcategory_id} does not belong to category {category_id}",
        )


# ============================================================================
# STEP 1: BASIC DETAILS + OPTIONS + VARIANTS
# ============================================================================


@router.post(
    "/step-1",
    response_model=Step1ProductResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Step 1: Create Product Draft with Basic Details",
    description="""
    Create a new product draft with basic information and auto-generated variants.
    
    This endpoint:
    - Creates product with DRAFT status
    - Auto-generates SKU and slug
    - Validates category/subcategory relationship
    - Validates selected option values against subcategory
    - Generates variants from selected option values
    - Prevents duplicate variant combinations
    - Tracks admin who created the product
    
    **Product Visibility (Multi-Tenant)**:
    - PUBLIC: Visible to everyone (global catalog)
    - VENDOR: Visible only to curated vendors (requires vendor_ids)
    
    **Visibility Rules**:
    - PUBLIC → vendor_ids must be empty
    - VENDOR → vendor_ids required, all must be ACTIVE
    - Duplicate vendor_ids automatically removed
    - All curation changes tracked with admin audit trail
    """,
)
@require_permission(PRODUCT_CREATE)
async def create_product_step1(
    product_data: Step1ProductCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step1ProductResponse:
    """
    Step 1: Create product with basic details and generate variants.
    """
    # Validate category/subcategory relationship
    await validate_category_subcategory(
        db, product_data.category_id, product_data.subcategory_id
    )

    # Validate option values and get variant generation data
    validation_result = await VariantGenerationService.validate_option_values(
        db, product_data.subcategory_id, product_data.selected_option_value_ids
    )

    # Generate SKU and slug
    sku = await generate_sku(db, None)
    base_slug = slugify(product_data.product_name)
    slug = await ensure_unique_slug(db, base_slug)

    # Create product
    product = Product(
        created_by_admin_id=current_user.id,
        subcategory_id=product_data.subcategory_id,
        name=product_data.product_name,
        sku=sku,
        slug=slug,
        base_price=product_data.base_price,
        compare_price=product_data.compare_price,
        tax_rate=product_data.gst_percentage,
        status=ProductStatus.DRAFT,
        wizard_completeness={
            "step_1": True,
            "step_2": False,
            "step_3": False,
            "step_4": False,
        },
    )

    db.add(product)
    await db.flush()  # Get product.id

    # Configure product visibility and vendor curation
    curated_vendors_count = await ProductVisibilityService.configure_product_visibility(
        db=db,
        product=product,
        visibility=product_data.product_visibility,
        vendor_ids=product_data.vendor_ids if product_data.vendor_ids else None,
        admin_id=current_user.id,
    )

    # Generate variants from option values using the variant generation service
    variants = await VariantGenerationService.generate_variants(
        db, product, product_data.selected_option_value_ids, product_data.stock
    )

    await db.commit()
    await db.refresh(product)

    # Return response
    return Step1ProductResponse(
        id=product.id,
        product_name=product.name,
        slug=product.slug,
        category_id=product_data.category_id,
        subcategory_id=product.subcategory_id,
        brand=product_data.brand,
        base_price=product.base_price,
        compare_price=product_data.compare_price,
        gst_percentage=product.tax_rate,
        stock=product_data.stock,
        status=product.status.value,
        current_step=1,
        created_by_admin_id=product.created_by_admin_id,
        variants_count=len(variants),
        product_visibility=product.product_visibility.value,
        curated_vendors_count=curated_vendors_count,
        created_at=product.created_at.isoformat(),
    )


@router.patch(
    "/{product_id}/step-1",
    response_model=Step1ProductResponse,
    summary="Step 1: Update Product Draft with Basic Details",
)
@require_permission(PRODUCT_UPDATE)
async def update_product_step1(
    product_id: int,
    product_data: Step1ProductCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step1ProductResponse:
    """
    Step 1: Update product basic details and regenerate variants.
    """
    # 1. Fetch product
    product = await get_product_by_admin(db, product_id)

    # Prevent editing published products
    if product.status == ProductStatus.PUBLISHED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot edit published products. Unpublish first or create a new draft version.",
        )

    # 2. Validate category/subcategory relationship
    await validate_category_subcategory(
        db, product_data.category_id, product_data.subcategory_id
    )

    # 3. Validate option values
    await VariantGenerationService.validate_option_values(
        db, product_data.subcategory_id, product_data.selected_option_value_ids
    )

    # 4. Update basic fields
    product.subcategory_id = product_data.subcategory_id
    product.name = product_data.product_name
    product.base_price = product_data.base_price
    product.compare_price = product_data.compare_price
    product.tax_rate = product_data.gst_percentage
    if hasattr(product, "brand") and product_data.brand is not None:
        product.brand = product_data.brand

    # 5. Configure product visibility and vendor curation
    curated_vendors_count = await ProductVisibilityService.configure_product_visibility(
        db=db,
        product=product,
        visibility=product_data.product_visibility,
        vendor_ids=product_data.vendor_ids if product_data.vendor_ids else None,
        admin_id=current_user.id,
    )

    # 6. Sync the variant with the selected option values.
    # Variants are referenced by stock rows (and possibly carts, orders, themes), so a
    # bulk delete fails with a foreign-key error: keep the matching variant and update it,
    # and only retire variants whose combination was deselected.
    new_hash = VariantGenerationService.generate_combination_hash(
        product_data.selected_option_value_ids
    )
    existing_variants = (
        await db.execute(
            select(ProductVariant).where(ProductVariant.product_id == product_id)
        )
    ).scalars().all()
    kept = next((v for v in existing_variants if v.combination_hash == new_hash), None)
    for old in existing_variants:
        if old is not kept:
            await _retire_variant(db, old)

    if kept is not None:
        kept.price = product.base_price
        kept.stock = product_data.stock
        kept.is_available = product_data.stock > 0
        await db.execute(
            update(ProductStock)
            .where(ProductStock.variant_id == kept.id)
            .values(quantity=product_data.stock)
        )
        variants = [kept]
    else:
        variants = await VariantGenerationService.generate_variants(
            db, product, product_data.selected_option_value_ids, product_data.stock
        )

    await db.commit()
    await db.refresh(product)

    return Step1ProductResponse(
        id=product.id,
        product_name=product.name,
        slug=product.slug,
        category_id=product_data.category_id,
        subcategory_id=product.subcategory_id,
        brand=product_data.brand,
        base_price=product.base_price,
        compare_price=product_data.compare_price,
        gst_percentage=product.tax_rate,
        stock=product_data.stock,
        status=product.status.value,
        current_step=1,
        created_by_admin_id=product.created_by_admin_id,
        variants_count=len(variants),
        product_visibility=product.product_visibility.value,
        curated_vendors_count=curated_vendors_count,
        created_at=product.created_at.isoformat(),
    )


# ============================================================================
# STEP 2: DESCRIPTION & SEO
# ============================================================================


@router.patch(
    "/{product_id}/step-2",
    response_model=Step2ProductResponse,
    summary="Step 2: Update Product Description & SEO",
    description="""
    Update product description and SEO metadata.
    
    This endpoint:
    - Updates description fields
    - Updates SEO meta tags
    - Adds technical specifications
    - Marks step 2 as complete
    """,
)
@require_permission(PRODUCT_UPDATE)
async def update_product_step2(
    product_id: int,
    product_data: Step2ProductUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step2ProductResponse:
    """
    Step 2: Update product description and SEO.
    """
    # Get product (admin can edit any product)
    product = await get_product_by_admin(db, product_id)

    # Prevent editing published products (optional - can be relaxed)
    if product.status == ProductStatus.PUBLISHED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot edit published products. Unpublish first or create a new draft version.",
        )

    # Update fields
    if product_data.short_description:
        product.description = product_data.short_description
    if product_data.full_description:
        product.description = product_data.full_description
    if product_data.meta_title:
        product.meta_title = product_data.meta_title
    if product_data.meta_description:
        product.meta_description = product_data.meta_description

    # Update specifications (stored in ProductSpecs table)
    if product_data.specifications:
        from app.products.models import ProductSpecs

        result = await db.execute(
            select(ProductSpecs).where(ProductSpecs.product_id == product_id)
        )
        specs = result.scalar_one_or_none()

        if specs:
            specs.specifications = product_data.specifications
        else:
            specs = ProductSpecs(
                product_id=product_id, specifications=product_data.specifications
            )
            db.add(specs)

    # Mark step 2 as complete
    product.wizard_completeness["step_2"] = True

    await db.commit()
    await db.refresh(product)

    return Step2ProductResponse(
        id=product.id,
        product_name=product.name,
        short_description=product.description or "",
        full_description=product.description or "",
        meta_title=product.meta_title,
        meta_description=product.meta_description,
        specifications=product_data.specifications or {},
        status=product.status.value,
        current_step=2,
    )


# ============================================================================
# STEP 3: IMAGE UPLOAD
# ============================================================================


@router.post(
    "/{product_id}/step-3/images",
    response_model=ImageUploadResponse,
    summary="Step 3: Upload Product Image",
    description="""
    Upload a product image (general or color-based).
    
    Supports:
    - General images (product-wide)
    - Color-based images (mapped to specific color option values)
    - Primary image designation
    - Multiple images per product
    """,
)
@require_permission(PRODUCT_UPDATE)
async def upload_product_image(
    product_id: int,
    file: UploadFile = File(...),
    color_option_value_id: Optional[int] = None,
    is_primary: bool = False,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> ImageUploadResponse:
    """
    Step 3: Upload product image.
    """
    # Get product
    product = await get_product_by_admin(db, product_id)

    # Upload to Cloudinary
    upload_result = await cloudinary_service.upload_product_image(
        file, product_id=product_id, folder=f"products/{product_id}"
    )

    # Create image record
    image = ProductImage(
        product_id=product_id,
        image_url=upload_result["url"],
        thumbnail_url=upload_result.get("thumbnail_url"),
        public_id=upload_result.get("public_id"),  # Store Cloudinary public ID
        alt_text=None,  # TODO: Accept from request
        # The UI sends a Color option value; images reference a variant of that colour
        color_variant_id=await ImageService.variant_for_color_option(
            db, product_id, color_option_value_id
        ),
        is_primary_for_variant=is_primary,
        display_order=0,  # TODO: Calculate based on existing images
        file_size=upload_result.get("size"),
        width=upload_result.get("width"),
        height=upload_result.get("height"),
    )

    db.add(image)

    # Mark step 3 as complete
    product.wizard_completeness["step_3"] = True

    await db.commit()
    await db.refresh(image)

    return ImageUploadResponse(
        id=image.id,
        image_url=image.image_url,
        thumbnail_url=upload_result.get("thumbnail_url", ""),
        display_order=image.display_order,
        is_primary=image.is_primary_for_variant,
        file_size=upload_result.get("size", 0),
        width=upload_result.get("width", 0),
        height=upload_result.get("height", 0),
        color_option_value_id=color_option_value_id if image.color_variant_id else None,
    )


@router.get(
    "/{product_id}/step-3",
    response_model=Step3ProductResponse,
    summary="Step 3: Get Product Images",
)
@require_permission(PRODUCT_UPDATE)
async def get_product_step3(
    product_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step3ProductResponse:
    """
    Get product images for step 3.
    """
    product = await get_product_by_admin(db, product_id, load_relationships=["images"])
    color_opts = await ImageService.color_options_for_variants(
        db, [img.color_variant_id for img in product.images]
    )

    # Convert images to response format
    images = [
        ImageUploadResponse(
            id=img.id,
            image_url=img.image_url,
            thumbnail_url=img.thumbnail_url or img.image_url,  # Fallback to full image
            display_order=img.display_order,
            is_primary=img.is_primary_for_variant,
            file_size=img.file_size or 0,
            width=img.width or 0,
            height=img.height or 0,
            color_option_value_id=color_opts.get(img.color_variant_id),
        )
        for img in product.images
    ]

    # Find primary image URL (first primary image or first image overall)
    primary_image_url = None
    if product.images:
        primary_img = next(
            (img for img in product.images if img.is_primary_for_variant), None
        )
        primary_image_url = (
            (primary_img or product.images[0]).image_url
            if (primary_img or product.images)
            else None
        )

    return Step3ProductResponse(
        id=product.id,
        product_name=product.name,
        images=images,
        primary_image_url=primary_image_url,
        status=product.status.value,
        current_step=3,
    )


@router.delete(
    "/{product_id}/step-3/images/{image_id}",
    response_model=ImageDeleteResponse,
    summary="Step 3: Delete Product Image",
    description="""
    Delete a product image with Cloudinary cleanup and automatic primary image reassignment.
    
    This endpoint:
    - Validates product and image existence
    - Validates image belongs to product
    - Deletes image from Cloudinary (safe failure handling)
    - If deleted image was primary:
        - Automatically assigns first remaining image as primary
        - Auto-fixes multiple primary images if data inconsistency exists
    - Deletes image from database
    - Returns deletion confirmation and new primary image ID (if any)
    
    Business Rules:
    - Cannot delete if image doesn't belong to product
    - Cloudinary deletion failures don't block database deletion
    - Primary image is automatically reassigned if needed
    - Data consistency is maintained (only one primary image)
    """,
)
@require_permission(PRODUCT_UPDATE)
async def delete_product_image(
    product_id: int,
    image_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> ImageDeleteResponse:
    """
    Step 3: Delete product image with Cloudinary cleanup and primary reassignment.

    Uses ImageService for clean separation of concerns and proper transaction handling.
    """
    # Delegate to service layer
    deleted_id, new_primary_id = await ImageService.delete_image(
        db=db, product_id=product_id, image_id=image_id
    )

    # Get remaining images count
    remaining_count = await ImageService.get_image_count(db, product_id)

    return ImageDeleteResponse(
        message="Image deleted successfully",
        deleted_image_id=deleted_id,
        new_primary_image_id=new_primary_id,
        remaining_images_count=remaining_count,
    )


# ============================================================================
# STEP 4: CUSTOMIZATION (BRANDING AREAS)
# ============================================================================


@router.get(
    "/{product_id}/step-4/customization",
    response_model=Step4CustomizationGetResponse,
    summary="Step 4: Get Product Customization Settings",
    description="""
    Retrieve product customization settings and branding areas with reference images.
    
    This endpoint:
    - Fetches product customization status
    - Returns all branding areas with coordinates
    - Includes reference image details for each area
    - Returns empty list if not customizable
    - Returns empty list if customizable but no areas defined yet
    
    Use Cases:
    - Display customization settings in admin UI
    - Show branding area coordinates on images
    - Retrieve customization pricing
    """,
)
@require_permission(PRODUCT_UPDATE)
async def get_product_customization(
    product_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step4CustomizationGetResponse:
    """
    Step 4: Get product customization settings.

    Returns complete customization details including reference images.
    """
    # Fetch product with relationships
    query = (
        select(Product)
        .where(Product.id == product_id)
        .options(
            selectinload(Product.product_branding_areas).selectinload(
                ProductBrandingArea.reference_image
            )
        )
    )

    result = await db.execute(query)
    product = result.scalar_one_or_none()

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product {product_id} not found",
        )

    # Build branding areas response with reference images
    branding_areas_response = []

    if product.is_customizable and hasattr(product, "product_branding_areas"):
        for area in product.product_branding_areas:
            branding_areas_response.append(
                ProductBrandingAreaDetailResponse(
                    id=area.id,
                    name=area.name,
                    reference_image=ReferenceImageInfo(
                        id=area.reference_image.id,
                        image_url=area.reference_image.image_url,
                    ),
                    x_coordinate=area.x_coordinate,
                    y_coordinate=area.y_coordinate,
                    width=area.width,
                    height=area.height,
                    customization_price=area.customization_price,
                    corners=area.corners,
                    surface=area.surface,
                    curvature=area.curvature,
                    print_method=area.print_method,
                )
            )

    return Step4CustomizationGetResponse(
        product_id=product.id,
        product_name=product.name,
        is_customizable=product.is_customizable,
        branding_areas=branding_areas_response,
    )


@router.patch(
    "/{product_id}/step-4/customization",
    response_model=Step4CustomizationResponse,
    summary="Step 4: Configure Product Customization",
    description="""
    Configure product customization settings with coordinate-based branding areas.
    
    This endpoint:
    - Sets whether product supports customization
    - Defines branding areas with visual positioning
    - Validates reference images belong to product
    - Validates positive dimensions
    - Removes all existing branding areas and creates new ones
    - Marks step 4 as complete
    
    Business Rules:
    - If is_customizable=false → removes all branding areas
    - If is_customizable=true → must have at least 1 branding area
    - Reference image must belong to product
    - Width and height must be positive
    - Customization price cannot be negative
    
    Use Cases:
    - Configure t-shirt with front/back print areas
    - Define mug customization zones
    - Set up promotional item branding positions
    """,
)
@require_permission(PRODUCT_UPDATE)
async def configure_product_customization(
    product_id: int,
    customization_data: Step4CustomizationRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step4CustomizationResponse:
    """
    Step 4: Configure product customization settings.

    Uses CustomizationService for clean separation of concerns and proper validation.
    """
    # Get product (admin can edit any product)
    product = await get_product_by_admin(db, product_id)

    # Prevent editing published products
    if product.status == ProductStatus.PUBLISHED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot edit published products. Unpublish first or create a new draft version.",
        )

    # Configure customization via service layer
    is_customizable, branding_areas = (
        await CustomizationService.configure_customization(
            db=db,
            product=product,
            is_customizable=customization_data.is_customizable,
            branding_areas=customization_data.branding_areas,
        )
    )

    # Mark step 4 as complete
    product.wizard_completeness["step_4"] = True

    # Commit transaction
    await db.commit()

    # Refresh to get latest data
    await db.refresh(product)
    for area in branding_areas:
        await db.refresh(area)

    # Build response
    branding_areas_response = [
        ProductBrandingAreaResponse(
            id=area.id,
            name=area.name,
            reference_image_id=area.reference_image_id,
            x_coordinate=area.x_coordinate,
            y_coordinate=area.y_coordinate,
            width=area.width,
            height=area.height,
            customization_price=area.customization_price,
            created_at=area.created_at.isoformat(),
        )
        for area in branding_areas
    ]

    message = (
        f"Customization {'enabled' if is_customizable else 'disabled'} successfully. "
        f"{len(branding_areas)} branding area(s) configured."
    )

    return Step4CustomizationResponse(
        id=product.id,
        product_name=product.name,
        is_customizable=product.is_customizable,
        branding_areas=branding_areas_response,
        status=product.status.value,
        current_step=4,
        message=message,
    )


# ============================================================================
# STEP 4: PUBLISH VALIDATION & PUBLISH
# ============================================================================


@router.get(
    "/{product_id}/step-4/validate",
    response_model=PublishValidationResponse,
    summary="Step 4: Validate Product for Publishing",
    description="""
    Validate if product is ready to be published.
    
    Checks:
    - At least one variant exists
    - All variants have stock > 0
    - At least one primary image exists
    - All required fields are filled
    """,
)
@require_permission(PRODUCT_UPDATE)
async def validate_product_for_publish(
    product_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> PublishValidationResponse:
    """
    Validate product is ready for publishing.
    """
    product = await get_product_by_admin(
        db, product_id, load_relationships=["variants", "images", "product_branding_areas"]
    )

    # Run validation
    validation_result = await PublishValidator.validate_product(db, product)

    return validation_result


@router.post(
    "/{product_id}/step-4/publish",
    response_model=ProductPublishResponse,
    summary="Step 4: Publish Product",
    description="""
    Publish a product to make it visible in the catalog.
    
    Prerequisites:
    - Product must pass all validation checks
    - All wizard steps must be complete
    """,
)
@require_permission(PRODUCT_UPDATE)
async def publish_product(
    product_id: int,
    # publish_data: ProductPublishRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> ProductPublishResponse:
    """
    Step 4: Publish product.
    """
    product = await get_product_by_admin(
        db, product_id, load_relationships=["variants", "images", "product_branding_areas"]
    )

    # Validate product is ready
    validation = await PublishValidator.validate_product(db, product)

    if not validation.is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "message": "Product validation failed",
                "errors": [error.dict() for error in validation.errors],
            },
        )

    # Update product status
    product.status = ProductStatus.PUBLISHED
    product.wizard_completeness["step_4"] = True

    await db.commit()
    await db.refresh(product)

    return ProductPublishResponse(
        id=product.id,
        product_name=product.name,
        slug=product.slug,
        status=product.status.value,
        published_at=datetime.utcnow().isoformat(),
        message="Product published successfully",
    )


@router.post(
    "/{product_id}/unpublish",
    response_model=dict,
    summary="Unpublish Product",
    description="Unpublish a product to make it a draft.",
)
@require_permission(PRODUCT_UPDATE)
async def unpublish_product(
    product_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> dict:
    """
    Unpublish a product to allow editing and remove it from catalog.
    """
    product = await get_product_by_admin(db, product_id)

    if product.status != ProductStatus.PUBLISHED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only published products can be unpublished",
        )

    product.status = ProductStatus.DRAFT

    await db.commit()
    await db.refresh(product)

    return {
        "success": True,
        "message": "Product unpublished successfully and is now a draft.",
        "status": product.status.value,
        "product_id": product.id
    }


# ============================================================================
# GET COMPLETE PRODUCT
# ============================================================================


@router.get(
    "/{product_id}/complete",
    response_model=CompleteProductResponse,
    summary="Get Complete Product Details",
    description="Fetch complete product details including all steps",
)
@require_permission(PRODUCT_UPDATE)
async def get_complete_product(
    product_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> CompleteProductResponse:
    """
    Get complete product details for all steps.
    """
    product = await get_product_by_admin(
        db,
        product_id,
        load_relationships=[
            "variants",
            "images",
            "branding_areas",
            "specs",
            "subcategory",
            "curations",
        ],
    )

    # Get category from subcategory
    category_id = product.subcategory.category_id
    color_opts = await ImageService.color_options_for_variants(
        db, [img.color_variant_id for img in product.images]
    )

    # Convert to response
    return CompleteProductResponse(
        id=product.id,
        created_by_admin_id=product.created_by_admin_id,
        product_name=product.name,
        slug=product.slug,
        category_id=category_id,
        subcategory_id=product.subcategory_id,
        brand=getattr(product, "brand", None),
        base_price=product.base_price,
        compare_price=product.compare_price,
        gst_percentage=product.tax_rate,
        stock=sum(v.stock for v in product.variants) if product.variants else 0,
        product_visibility=product.product_visibility.value,
        vendor_ids=product.vendor_ids,
        short_description=product.description,
        full_description=product.description,
        meta_title=product.meta_title,
        meta_description=product.meta_description,
        specifications=product.specs.specifications if (product.specs and product.specs.specifications) else {},
        images=[
            ImageUploadResponse(
                id=img.id,
                image_url=img.image_url,
                thumbnail_url=img.thumbnail_url or img.image_url,
                file_size=img.file_size or 0,
                width=img.width or 0,
                height=img.height or 0,
                is_primary=img.is_primary_for_variant,
                display_order=img.display_order,
                color_option_value_id=color_opts.get(img.color_variant_id),
            )
            for img in product.images
        ],
        primary_image_url=next(
            (img.image_url for img in product.images if img.is_primary_for_variant),
            None,
        ),
        branding_areas=[
            BrandingAreaResponse(
                id=area.id,
                area_name=area.area_display_name,
                max_width=area.max_width_cm,
                max_height=area.max_height_cm,
                notes=area.area_description,
            )
            for area in product.branding_areas
        ] if hasattr(product, "branding_areas") and product.branding_areas else [],
        variants=[
            VariantSummary(
                id=var.id,
                sku=var.sku,
                combination_name=var.combination_name or var.name or "",
                price=var.price or product.base_price,
                stock=var.stock or 0,
                is_available=var.is_available,
            )
            for var in product.variants
        ] if product.variants else [],
        status=product.status.value,
        current_step=4 if product.status == ProductStatus.PUBLISHED else 3,
        created_at=product.created_at.isoformat(),
        updated_at=product.updated_at.isoformat(),
    )


# ============================================================================
#                       STEP-4 CUSTOMIZATION VALIDATION & DELETION
# ============================================================================


@router.get(
    "/{product_id}/step-4/customization/validate",
    response_model=Step4ValidationResponse,
    summary="Step 4: Validate Customization Configuration",
    description="""
    Validate product customization settings before publishing.
    
    Runs 12 validation rules:
    1. Product exists
    2. Product is ACTIVE
    3. Product has has_customization=True
    4. At least one branding area exists
    5. Each area has non-empty name
    6. Each area has price > 0
    7. Each area has valid coordinates (x, y >= 0)
    8. Each area has width, height > 0
    9. Each area has reference_image_id
    10. Reference image exists
    11. Reference image belongs to same product
    12. (Reserved for future validations)
    
    Returns structured validation result with error details.
    """,
)
@require_permission(PRODUCT_UPDATE)
async def validate_customization(
    product_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> Step4ValidationResponse:
    """
    Validate customization configuration for a product.
    """
    validator = CustomizationValidatorService(db)

    # Run validation
    result = await validator.validate_step4_customization(product_id)

    # Get product info for response
    stmt = select(Product).where(Product.id == product_id)
    db_result = await db.execute(stmt)
    product = db_result.scalar_one_or_none()

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with ID {product_id} not found",
        )

    # Count branding areas
    stmt = select(ProductBrandingArea).where(
        ProductBrandingArea.product_id == product_id
    )
    db_result = await db.execute(stmt)
    areas = db_result.scalars().all()

    return Step4ValidationResponse(
        is_valid=result.is_valid,
        errors=[
            ValidationErrorSchema(field=err.field, code=err.code, message=err.message)
            for err in result.errors
        ],
        product_id=product_id,
        customization_enabled=product.is_customizable,
        areas_count=len(areas),
    )


@router.delete(
    "/{product_id}/step-4/customization",
    response_model=DeleteCustomizationResponse,
    summary="Step 4: Delete Entire Customization",
    description="""
    Delete all customization settings for a product.
    
    This endpoint:
    - Deletes all ProductBrandingArea records
    - Sets has_customization=False
    - Cannot be used on published products (must unpublish first)
    - Transaction safety (all-or-nothing)
    
    After deletion, product will have no customization options.
    """,
)
@require_permission(PRODUCT_UPDATE)
async def delete_entire_customization(
    product_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> DeleteCustomizationResponse:
    """
    Delete all customization settings for a product.
    """
    validator = CustomizationValidatorService(db)

    result = await validator.delete_entire_customization(
        product_id=product_id, admin_id=current_user.id
    )

    return DeleteCustomizationResponse(**result)


@router.delete(
    "/{product_id}/step-4/customization/areas/{area_id}",
    response_model=DeleteBrandAreaResponse,
    summary="Step 4: Delete Specific Branding Area",
    description="""
    Delete a specific branding area from product customization.
    
    This endpoint:
    - Deletes the specified ProductBrandingArea
    - Auto-disables customization if this is the last area
    - Cannot be used on published products (must unpublish first)
    - Validates area belongs to product (security check)
    - Transaction safety
    
    If you delete the last area, has_customization will be set to False automatically.
    """,
)
@require_permission(PRODUCT_UPDATE)
async def delete_branding_area(
    product_id: int,
    area_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
) -> DeleteBrandAreaResponse:
    """
    Delete a specific branding area from product.
    """
    validator = CustomizationValidatorService(db)

    result = await validator.delete_brand_area(
        product_id=product_id, area_id=area_id, admin_id=current_user.id
    )

    return DeleteBrandAreaResponse(**result)
