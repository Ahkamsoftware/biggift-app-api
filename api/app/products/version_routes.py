# """
# Product Version Routes

# Admin endpoints for managing product version history.
# """

# from fastapi import APIRouter, Depends, HTTPException, status, Request, Query
# from sqlalchemy.ext.asyncio import AsyncSession
# from sqlalchemy import select
# from typing import List, Optional
# from pydantic import BaseModel, Field

# from app.core.db import get_session
# from app.auth.dependencies import get_current_active_user
# from app.rbac.dependencies import require_permission
# from app.users.models import User
# from app.products.models import Product, ProductVersion
# from app.products.version_service import ProductVersionService
# from app.core.permissions import PRODUCT_UPDATE

# router = APIRouter(prefix="/admin/products", tags=["Admin - Product Versions"])


# class ProductVersionResponse(BaseModel):
#     """Product version details."""

#     id: int
#     product_id: int
#     version: int
#     snapshot: dict
#     changed_by_id: int
#     change_reason: Optional[str]
#     created_at: str

#     class Config:
#         from_attributes = True


# class VersionComparisonResponse(BaseModel):
#     """Comparison between two versions."""

#     product_id: int
#     version1: int
#     version2: int
#     differences: dict


# @router.get(
#     "/{product_id}/versions",
#     response_model=List[ProductVersionResponse],
# )
# async def get_product_versions(
#     product_id: int,
#     limit: int = Query(50, ge=1, le=100),
#     offset: int = Query(0, ge=0),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Get version history for a product.

#     Returns versions in descending order (newest first).
#     Useful for audit trails and rollback scenarios.
#     """
#     # Verify product exists
#     result = await db.execute(select(Product).where(Product.id == product_id))
#     product = result.scalar_one_or_none()

#     if not product:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail=f"Product with id {product_id} not found",
#         )

#     versions = await ProductVersionService.get_product_versions(
#         db, product_id, limit=limit, offset=offset
#     )

#     return [
#         ProductVersionResponse(
#             id=v.id,
#             product_id=v.product_id,
#             version=v.version,
#             snapshot=v.snapshot,
#             changed_by_id=v.changed_by_id,
#             change_reason=v.change_reason,
#             created_at=v.created_at.isoformat(),
#         )
#         for v in versions
#     ]


# @router.get(
#     "/{product_id}/versions/{version_number}",
#     response_model=ProductVersionResponse,
# )
# async def get_product_version(
#     product_id: int,
#     version_number: int,
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Get a specific version of a product.
#     """
#     version = await ProductVersionService.get_version_by_number(
#         db, product_id, version_number
#     )

#     if not version:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail=f"Version {version_number} not found for product {product_id}",
#         )

#     return ProductVersionResponse(
#         id=version.id,
#         product_id=version.product_id,
#         version=version.version,
#         snapshot=version.snapshot,
#         changed_by_id=version.changed_by_id,
#         change_reason=version.change_reason,
#         created_at=version.created_at.isoformat(),
#     )


# @router.get(
#     "/{product_id}/versions/compare/{version1}/{version2}",
#     response_model=VersionComparisonResponse,
# )
# async def compare_product_versions(
#     product_id: int,
#     version1: int,
#     version2: int,
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Compare two versions of a product.

#     Returns the differences between the two versions.
#     Useful for understanding what changed between versions.
#     """
#     # Get both versions
#     v1 = await ProductVersionService.get_version_by_number(db, product_id, version1)
#     v2 = await ProductVersionService.get_version_by_number(db, product_id, version2)

#     if not v1:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail=f"Version {version1} not found for product {product_id}",
#         )

#     if not v2:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail=f"Version {version2} not found for product {product_id}",
#         )

#     differences = ProductVersionService.compare_versions(v1, v2)

#     return VersionComparisonResponse(
#         product_id=product_id,
#         version1=version1,
#         version2=version2,
#         differences=differences,
#     )


# @router.post(
#     "/{product_id}/versions/snapshot",
#     response_model=ProductVersionResponse,
#     status_code=status.HTTP_201_CREATED,
# )
# @require_permission(PRODUCT_UPDATE)
# async def create_product_snapshot(
#     product_id: int,
#     change_reason: Optional[str] = None,
#     current_user: User = Depends(get_current_active_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Manually create a version snapshot of a product.

#     Useful for creating checkpoints before major changes.

#     Requires: PRODUCT_UPDATE permission
#     """
#     # Get product
#     result = await db.execute(select(Product).where(Product.id == product_id))
#     product = result.scalar_one_or_none()

#     if not product:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail=f"Product with id {product_id} not found",
#         )

#     # Create version
#     version = await ProductVersionService.create_product_version(
#         db, product, current_user.id, change_reason
#     )

#     await db.commit()
#     await db.refresh(version)

#     return ProductVersionResponse(
#         id=version.id,
#         product_id=version.product_id,
#         version=version.version,
#         snapshot=version.snapshot,
#         changed_by_id=version.changed_by_id,
#         change_reason=version.change_reason,
#         created_at=version.created_at.isoformat(),
#     )
