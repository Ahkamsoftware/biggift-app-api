"""
Admin Product Management Routes
================================

Admin-only endpoints for product lifecycle management:
- Product CRUD operations
- Approval workflow (pending → published)
- Variant management
- Bulk operations
- Lead capture for catalog downloads
"""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional

from app.core.db import get_session
from app.core.ratelimit import rate_limit
from app.core.cache import invalidate_cache
from app.core.pagination import PaginatedParams, PaginatedResponse
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import require_permission
from app.users.models import User
from app.products.admin_service import ProductAdminService
from app.products.schemas import (
    ProductRead,
    ProductUpdate,
    ProductCreateRequest,
    LeadCapture,
    VariantRead,
    VariantCreate,
)
from app.products.extended_schemas import (
    VariantUpdateRequest,
    StockUpdateRequest,
    BulkApproveRequest,
    BulkArchiveRequest,
    BulkStockUpdateRequest,
)
from app.products.models import CatalogLead
from app.products.enums import ProductStatus, ProductVisibility
from app.core.permissions import PRODUCT_APPROVE, PRODUCT_CREATE, PRODUCT_UPDATE

router = APIRouter(prefix="/products", tags=["ADMIN - PRODUCTS"])


# ============================================================================
# APPROVAL WORKFLOW
# ============================================================================


@router.get(
    "/pending",
    response_model=List[ProductRead],
    summary="List pending product approvals",
    dependencies=[Depends(rate_limit(60, 60))],
)
@require_permission(PRODUCT_APPROVE)
async def list_pending_approvals(
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Platform-wide list of products awaiting publishing approval.
    """
    return await ProductAdminService.get_pending_reviews(db)


@router.post(
    "/approve/{product_id}",
    summary="Approve and publish product",
)
@require_permission(PRODUCT_APPROVE)
async def publish_vendor_product(
    product_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Action to publish a vendor product to the global catalog.
    """
    success = await ProductAdminService.approve_product(db, product_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Approval failed. Product may already be published or missing.",
        )

    # Audit Log
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.APPROVE,
        entity_type=AuditEntity.PRODUCT,
        entity_id=str(product_id),
        request=request,
    )

    return {"message": "Product successfully published."}


@router.get(
    "/",
    response_model=PaginatedResponse[ProductRead],
    summary="List all products (admin view)",
    dependencies=[Depends(rate_limit(60, 60))],
)
@require_permission(PRODUCT_APPROVE)
async def list_admin_products(
    request: Request,
    current_user: User = Depends(get_current_active_user),
    status: Optional[ProductStatus] = None,
    visibility: Optional[ProductVisibility] = None,
    vendor_id: Optional[int] = None,
    params: PaginatedParams = Depends(),
    db: AsyncSession = Depends(get_session),
):
    """
    Paginated endpoint for admins to browse all products (including drafts).
    """
    result = await ProductAdminService.get_all_products(
        db,
        params=params,
        status_filter=status,
        visibility_filter=visibility,
        vendor_id_filter=vendor_id,
    )

    # Convert SQLAlchemy models to Pydantic schemas then to dicts
    return {
        "data": [
            ProductRead.model_validate(product).model_dump()
            for product in result["data"]
        ],
        "meta": result["meta"],
    }


@router.delete(
    "/{product_id}",
    summary="Delete (archive) product",
    description="Soft delete by setting status to ARCHIVED. Archived products are hidden from all listings.",
)
@require_permission(PRODUCT_UPDATE)
async def delete_product(
    product_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Delete product (Admin only).

    Performs a soft delete by setting status to ARCHIVED, so the product
    disappears from admin and public listings without breaking referential
    integrity (orders, themes and reviews keep their links).
    """
    await ProductAdminService.delete_product(db, product_id)

    # Invalidate affected caches
    await invalidate_cache("products")

    return {"message": "Product deleted successfully."}


# ============================================================================
# PRODUCT CRUD OPERATIONS
# ============================================================================


# @router.post(
#     "/products", response_model=ProductRead, status_code=status.HTTP_201_CREATED
# )
# @require_permission(PRODUCT_CREATE)
# async def create_product(
#     product_data: ProductCreateRequest,
#     request: Request,
#     current_user: User = Depends(get_current_active_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Create a new product (Admin only).

#     Supports:
#     - Platform products (vendor_id = NULL)
#     - Brand Store products (vendor_id = specified vendor)
#     - Wizard completeness tracking
#     - Draft or Published status
#     """
#     product = await ProductAdminService.create_platform_product(
#         db, product_data, current_user.id
#     )
#     return product


# @router.patch("/products/{product_id}", response_model=ProductRead)
# @require_permission(PRODUCT_UPDATE)
# async def update_product(
#     product_id: int,
#     product_data: ProductUpdate,
#     request: Request,
#     current_user: User = Depends(get_current_active_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Update product details (Admin only).

#     Allows partial updates to product fields.
#     Automatically handles slug updates and creates 301 redirects.
#     """
#     product = await ProductAdminService.update_product(db, product_id, product_data)

#     # Invalidate affected caches
#     await invalidate_cache("products")

#     return product


# @router.delete("/products/{product_id}")
# @require_permission(PRODUCT_UPDATE)
# async def delete_product(
#     product_id: int,
#     request: Request,
#     current_user: User = Depends(get_current_active_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Delete product (Admin only).

#     Performs soft delete by setting status to ARCHIVED.
#     """
#     success = await ProductAdminService.delete_product(db, product_id)

#     # Invalidate affected caches
#     await invalidate_cache("products")

#     return {"message": "Product deleted successfully."}


# ============================================================================
# VARIANT MANAGEMENT
# ============================================================================


# @router.post("/products/{product_id}/variants", response_model=VariantRead)
# @require_permission(PRODUCT_UPDATE)
# async def add_product_variant(
#     product_id: int,
#     variant_data: VariantCreate,
#     request: Request,
#     current_user: User = Depends(get_current_active_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Add a new variant to existing product.

#     Variants represent different options (size, color, etc.) for a product.
#     """
#     variant = await ProductAdminService.add_variant(db, product_id, variant_data)
#     return variant


# @router.patch("/variants/{variant_id}", response_model=VariantRead)
# @require_permission(PRODUCT_UPDATE)
# async def update_variant(
#     variant_id: int,
#     variant_data: VariantUpdateRequest,
#     request: Request,
#     current_user: User = Depends(get_current_active_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Update variant details.

#     Allows partial updates to variant fields.
#     """
#     update_dict = variant_data.model_dump(exclude_unset=True)
#     variant = await ProductAdminService.update_variant(db, variant_id, update_dict)
#     return variant


# @router.delete("/variants/{variant_id}")
# @require_permission(PRODUCT_UPDATE)
# async def delete_variant(
#     variant_id: int,
#     request: Request,
#     current_user: User = Depends(get_current_active_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Delete variant.

#     Permanently removes the variant from the product.
#     """
#     success = await ProductAdminService.delete_variant(db, variant_id)
#     return {"message": "Variant deleted successfully."}


# @router.patch("/variants/{variant_id}/stock")
# @require_permission(PRODUCT_UPDATE)
# async def update_variant_stock(
#     variant_id: int,
#     stock_data: StockUpdateRequest,
#     request: Request,
#     current_user: User = Depends(get_current_active_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Update variant stock quantity.

#     Updates the available stock count and low stock threshold.
#     """
#     stock = await ProductAdminService.update_variant_stock(
#         db, variant_id, stock_data.quantity, stock_data.low_stock_threshold
#     )
#     return {"message": "Stock updated successfully.", "stock": stock}


# # ============================================================================
# # BULK OPERATIONS
# # ============================================================================


# @router.post("/bulk/approve")
# @require_permission(PRODUCT_APPROVE)
# async def bulk_approve_products(
#     bulk_data: BulkApproveRequest,
#     request: Request,
#     current_user: User = Depends(get_current_active_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Bulk approve multiple products.

#     Efficiently publish multiple pending products in one operation.
#     """
#     result = await ProductAdminService.bulk_approve_products(
#         db, bulk_data.product_ids, current_user.id
#     )

#     # Invalidate all product caches after bulk approval
#     await invalidate_cache("products")

#     return result


# @router.post("/bulk/archive")
# @require_permission(PRODUCT_UPDATE)
# async def bulk_archive_products(
#     bulk_data: BulkArchiveRequest,
#     request: Request,
#     current_user: User = Depends(get_current_active_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Bulk archive multiple products.

#     Efficiently remove multiple products from catalog in one operation.
#     """
#     result = await ProductAdminService.bulk_archive_products(db, bulk_data.product_ids)

#     # Invalidate all product caches after bulk archive
#     await invalidate_cache("products")

#     return result


# @router.post("/bulk/update-stock")
# @require_permission(PRODUCT_UPDATE)
# async def bulk_update_stock(
#     bulk_data: BulkStockUpdateRequest,
#     request: Request,
#     current_user: User = Depends(get_current_active_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Bulk update stock for multiple variants.

#     Request format:
#     {
#         "updates": [
#             {"variant_id": 1, "quantity": 50},
#             {"variant_id": 2, "quantity": 30}
#         ]
#     }
#     """
#     result = await ProductAdminService.bulk_update_stock(db, bulk_data.updates)
#     return result


# ============================================================================
# CATALOG LEAD CAPTURE
# ============================================================================


@router.post(
    "/catalogue/download",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit(5, 60))],
)
async def capture_catalog_lead(
    lead_in: LeadCapture, db: AsyncSession = Depends(get_session)
):
    """
    Capture lead data before catalog download.

    Stores the user's information for sales follow-up.
    Rate limited to prevent spam (5 requests per minute).

    **Rate Limit:** 5 requests per minute per IP
    """
    lead = CatalogLead(
        full_name=lead_in.full_name,
        email=lead_in.email,
        company_name=lead_in.company_name,
        phone_number=lead_in.phone_number,
        catalog_version=lead_in.catalog_version,
        source_url=lead_in.source_url,
    )
    db.add(lead)
    await db.commit()
    await db.refresh(lead)

    # In a real scenario, this would trigger a PDF generation or return a signed S3 URL
    return {
        "message": "Lead captured successfully. Starting download...",
        "download_url": "/static/catalogs/latest.pdf",
    }
