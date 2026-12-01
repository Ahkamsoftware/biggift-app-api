"""
Product Visibility Service

Service layer for managing product visibility and vendor curation.
Handles multi-tenant access control for VENDOR visibility products.
"""

from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from fastapi import HTTPException, status

from app.products.models import Product
from app.products.enums import ProductVisibility
from app.vendors.models import Vendor, VendorCuration, VendorStatus


class ProductVisibilityService:
    """
    Service for managing product visibility and vendor curation mappings.
    
    Business Rules:
    - PUBLIC products: No vendor_ids required, visible to everyone
    - VENDOR products: Requires vendor_ids, visible only to curated vendors
    - All vendors must exist and have status = ACTIVE
    - Duplicate vendor_ids are automatically removed
    - Curation changes tracked with created_by_id for audit trail
    """

    @staticmethod
    async def validate_visibility_request(
        visibility: str,
        vendor_ids: Optional[List[int]] = None
    ) -> None:
        """
        Validate visibility and vendor_ids combination.
        
        Args:
            visibility: Must be PUBLIC or VENDOR
            vendor_ids: List of vendor IDs (required for VENDOR, empty for PUBLIC)
            
        Raises:
            ValueError: If validation fails
        """
        if visibility == ProductVisibility.VENDOR:
            if not vendor_ids or len(vendor_ids) == 0:
                raise ValueError(
                    "vendor_ids required when product_visibility is VENDOR"
                )
        elif visibility == ProductVisibility.PUBLIC:
            if vendor_ids and len(vendor_ids) > 0:
                raise ValueError(
                    "vendor_ids must be empty when product_visibility is PUBLIC"
                )

    @staticmethod
    async def validate_vendor_ids(
        db: AsyncSession,
        vendor_ids: List[int]
    ) -> List[int]:
        """
        Validate that all vendor_ids exist and are ACTIVE.
        
        Args:
            db: Database session
            vendor_ids: List of vendor IDs to validate
            
        Returns:
            List of validated unique vendor IDs
            
        Raises:
            HTTPException 400: If any vendor doesn't exist or is not ACTIVE
        """
        if not vendor_ids:
            return []
        
        # Remove duplicates while preserving insertion order
        unique_vendor_ids = list(dict.fromkeys(vendor_ids))
        
        # Query vendors
        result = await db.execute(
            select(Vendor).where(Vendor.id.in_(unique_vendor_ids))
        )
        vendors = result.scalars().all()
        
        # Check all vendors exist
        found_vendor_ids = {v.id for v in vendors}
        missing_ids = set(unique_vendor_ids) - found_vendor_ids
        
        if missing_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Vendors not found: {sorted(missing_ids)}"
            )
        
        # Check all vendors are ACTIVE
        inactive_vendors = [
            {"id": v.id, "status": v.status.value}
            for v in vendors
            if v.status != VendorStatus.ACTIVE
        ]
        
        if inactive_vendors:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "message": "One or more vendors are not ACTIVE",
                    "inactive_vendors": inactive_vendors
                }
            )
        
        return unique_vendor_ids

    @staticmethod
    async def configure_product_visibility(
        db: AsyncSession,
        product: Product,
        visibility: str,
        vendor_ids: Optional[List[int]],
        admin_id: int
    ) -> int:
        """
        Configure product visibility and vendor curation mappings.
        
        This method:
        - Validates visibility and vendor_ids combination
        - Validates all vendors exist and are ACTIVE
        - Deletes existing curation mappings
        - Creates new curation mappings if visibility=VENDOR
        - Tracks admin_id in created_by_id for audit trail
        
        Args:
            db: Database session (transaction managed by caller)
            product: Product instance to configure
            visibility: PUBLIC or VENDOR
            vendor_ids: List of vendor IDs (required for VENDOR)
            admin_id: ID of admin making the change (for audit trail)
            
        Returns:
            Number of vendor curation mappings created
            
        Raises:
            ValueError: If validation fails
            HTTPException 400: If vendors validation fails
        """
        # Validate visibility request
        await ProductVisibilityService.validate_visibility_request(
            visibility=visibility,
            vendor_ids=vendor_ids
        )
        
        # Update product visibility
        product.product_visibility = ProductVisibility(visibility)
        
        # Delete existing curation mappings (idempotent cleanup)
        await db.execute(
            delete(VendorCuration).where(
                VendorCuration.product_id == product.id
            )
        )
        
        # If VENDOR visibility, create new curation mappings
        if visibility == ProductVisibility.VENDOR and vendor_ids:
            # Validate vendors
            validated_vendor_ids = await ProductVisibilityService.validate_vendor_ids(
                db=db,
                vendor_ids=vendor_ids
            )
            
            # Create curation mappings
            for vendor_id in validated_vendor_ids:
                curation = VendorCuration(
                    vendor_id=vendor_id,
                    product_id=product.id,
                    created_by_id=admin_id
                )
                db.add(curation)
            
            await db.flush()  # Ensure mappings are created
            
            return len(validated_vendor_ids)
        
        return 0

    @staticmethod
    async def get_product_curated_vendors(
        db: AsyncSession,
        product_id: int
    ) -> List[int]:
        """
        Get list of vendor IDs curated for this product.
        
        Args:
            db: Database session
            product_id: Product ID
            
        Returns:
            List of vendor IDs (empty if PUBLIC or no curations)
        """
        result = await db.execute(
            select(VendorCuration.vendor_id).where(
                VendorCuration.product_id == product_id
            )
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_curations_count(
        db: AsyncSession,
        product_id: int
    ) -> int:
        """
        Get count of vendor curations for a product.
        
        Args:
            db: Database session
            product_id: Product ID
            
        Returns:
            Number of vendors curated for this product
        """
        result = await db.execute(
            select(VendorCuration).where(
                VendorCuration.product_id == product_id
            )
        )
        return len(result.scalars().all())

    @staticmethod
    async def is_vendor_curated_for_product(
        db: AsyncSession,
        vendor_id: int,
        product_id: int
    ) -> bool:
        """
        Check if a vendor is curated for a specific product.
        
        Used for access control validation.
        
        Args:
            db: Database session
            vendor_id: Vendor ID to check
            product_id: Product ID to check
            
        Returns:
            True if vendor is curated, False otherwise
        """
        result = await db.execute(
            select(VendorCuration).where(
                VendorCuration.vendor_id == vendor_id,
                VendorCuration.product_id == product_id
            )
        )
        return result.scalar_one_or_none() is not None
