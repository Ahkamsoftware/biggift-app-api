"""
Product Request Service.

Handles logic for creating, updating, and querying product requests.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update, and_, desc
from sqlalchemy.orm import joinedload

from app.product_requests.models import ProductRequest
from app.product_requests.enums import RequestStatus
from app.core.pagination import PaginatedParams, paginate_query
from app.products.models import Product, Category
from app.products.enums import ProductStatus, VisibilityType
from app.notifications.service import notification_service


class ProductRequestService:
    """Service for managing product requests."""

    async def create_request(
        self, db: AsyncSession, request_data: dict, vendor_id: int, requester_id: int
    ) -> ProductRequest:
        """Create a new product request."""
        # Service-level validation for images
        images = request_data.get("reference_images") or []
        if len(images) > 5:
            raise HTTPException(status_code=400, detail="Maximum 5 images allowed")

        # Process images and upload to Cloudinary if base64
        processed_images = []
        for img in images:
            if isinstance(img, str) and img.startswith("data:"):
                # Rough estimate of base64 size
                if len(img) * 0.75 > 10 * 1024 * 1024:
                    raise HTTPException(status_code=400, detail="Image size exceeds 10MB")
                
                from app.core.media_service import MediaUploadService
                result = await MediaUploadService.upload_product_request_image_base64(img, vendor_id)
                processed_images.append(result["url"])
            else:
                processed_images.append(img)

        request_data["reference_images"] = processed_images

        product_request = ProductRequest(
            **request_data,
            vendor_id=vendor_id,
            requester_id=requester_id,
            status=RequestStatus.PENDING,
        )
        db.add(product_request)
        await db.commit()
        await db.refresh(product_request)
        return product_request

    async def get_request(
        self, db: AsyncSession, request_id: int
    ) -> Optional[ProductRequest]:
        """Get request by ID."""
        result = await db.execute(
            select(ProductRequest)
            .options(joinedload(ProductRequest.requester))
            .where(ProductRequest.id == request_id)
        )
        request = result.scalar_one_or_none()
        if request and request.requester:
            setattr(request, "requester_name", request.requester.full_name)
        return request

    async def list_requests(
        self,
        db: AsyncSession,
        params: PaginatedParams,
        vendor_id: Optional[int] = None,
        status: Optional[RequestStatus] = None,
        requester_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """List requests with filtering."""
        query = select(ProductRequest).options(joinedload(ProductRequest.requester))

        if vendor_id:
            query = query.where(ProductRequest.vendor_id == vendor_id)

        if requester_id:
            query = query.where(ProductRequest.requester_id == requester_id)

        if status:
            query = query.where(ProductRequest.status == status)

        # Default sort
        query = query.order_by(desc(ProductRequest.created_at))

        result = await paginate_query(
            db=db,
            query=query,
            model=ProductRequest,
            params=params,
            search_fields=["product_name", "description"],
        )

        # Map requester name manually if needed, or let Pydantic handle it if we fix the schema
        for item in result["data"]:
            if hasattr(item, "requester") and item.requester:
                setattr(item, "requester_name", item.requester.full_name)

        return result

    async def update_request_status(
        self,
        db: AsyncSession,
        request_id: int,
        status: RequestStatus,
        reviewer_id: int,
        admin_comments: Optional[str] = None,
    ) -> Optional[ProductRequest]:
        """
        Update request status (Approve/Reject).
        If APPROVED, creates a Draft Product.
        """
        request = await self.get_request(db, request_id)
        if not request:
            return None

        request.status = status
        request.reviewed_by_id = reviewer_id
        request.reviewed_at = datetime.utcnow()
        if admin_comments:
            request.admin_comments = admin_comments

        await db.commit()

        # Trigger Notification
        if request.requester and request.requester.email:
            if status == RequestStatus.APPROVED:
                await notification_service.notify_product_request_approved(
                    db,
                    to_email=request.requester.email,
                    product_name=request.product_name,
                    admin_comments=admin_comments or "",
                    user_id=request.requester_id,
                )
            elif status == RequestStatus.REJECTED:
                await notification_service.notify_product_request_rejected(
                    db,
                    to_email=request.requester.email,
                    product_name=request.product_name,
                    reason=admin_comments or "Does not meet requirements.",
                    user_id=request.requester_id,
                )

        # If successfully approved, create the product
        if status == RequestStatus.APPROVED and not request.created_product_id:
            try:
                await self._create_product_from_request(db, request)
            except Exception as e:
                # Log error but don't fail the status update completely?
                pass

        await db.refresh(request)
        return request

    async def _create_product_from_request(
        self, db: AsyncSession, request: ProductRequest
    ):
        """Internal method to create a draft product from a request."""

        # Generate a slug (simple version)
        import slugify

        slug = slugify.slugify(request.product_name)

        # Ensure uniqueness of slug (basic check, might need better logic in prod)
        # For MVP, we add a random suffix if needed or trust the product service to handle it.
        # We'll construct the product manually here.

        new_product = Product(
            name=request.product_name,
            slug=f"{slug}-{int(datetime.utcnow().timestamp())}",  # Ensure unique slug
            description=request.description,
            vendor_id=request.vendor_id,
            category_id=request.category_id,
            status=ProductStatus.DRAFT,
            visibility=VisibilityType.PRIVATE,
            base_price=request.expected_price or 0,
            is_active=False,
            # We can copy images too if needed, but Product model structure
            # might require them in specific format or separate table (ProductImage).
            # For now, we'll leave images for the vendor to configure in the draft.
        )

        db.add(new_product)
        await db.flush()  # Get ID

        request.created_product_id = new_product.id
        await db.commit()


# Global instance
product_request_service = ProductRequestService()
