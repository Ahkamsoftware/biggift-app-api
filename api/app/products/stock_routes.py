"""
Stock Management Routes

Admin and system endpoints for stock reservations and inventory management.
"""

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, List
from pydantic import BaseModel, Field

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import require_permission
from app.users.models import User
from app.products.stock_service import get_stock_service
from app.core.permissions import PRODUCT_UPDATE

router = APIRouter(prefix="/admin/stock", tags=["Admin - Stock Management"])


class StockReservationRequest(BaseModel):
    """Request to reserve stock."""

    variant_id: int = Field(..., description="Product variant ID")
    quantity: int = Field(..., gt=0, description="Quantity to reserve")
    user_id: Optional[int] = Field(None, description="User ID reserving stock")
    order_id: Optional[int] = Field(None, description="Order ID if known")
    timeout_minutes: int = Field(
        15, ge=1, le=120, description="Reservation timeout in minutes"
    )


class StockUpdateRequest(BaseModel):
    """Request to update stock quantity."""

    variant_id: int = Field(..., description="Product variant ID")
    quantity_change: int = Field(
        ..., description="Quantity change (positive to add, negative to reduce)"
    )


class AvailableStockResponse(BaseModel):
    """Available stock information."""

    variant_id: int
    physical_stock: int
    reserved_stock: int
    available_stock: int


class StockLogResponse(BaseModel):
    """Stock ledger entry response."""

    id: int
    variant_id: int
    transaction_type: str
    change_amount: int
    balance_after: int
    reference_id: Optional[str]
    reason: Optional[str]
    performed_by_id: Optional[int]
    created_at: datetime

    class Config:
        from_attributes = True


@router.post(
    "/reserve",
    status_code=status.HTTP_201_CREATED,
)
async def reserve_stock(
    reservation_data: StockReservationRequest,
    db: AsyncSession = Depends(get_session),
):
    """
    Reserve stock for a variant.

    Uses pessimistic locking (SELECT FOR UPDATE) to prevent race conditions.
    Creates a time-limited reservation that expires automatically.

    Use this during checkout to hold stock while payment is processing.
    """
    stock_service = get_stock_service(db)
    reservation = await stock_service.reserve_stock(
        variant_id=reservation_data.variant_id,
        quantity=reservation_data.quantity,
        user_id=reservation_data.user_id,
        order_id=reservation_data.order_id,
        timeout_minutes=reservation_data.timeout_minutes,
    )

    await db.commit()

    return {
        "reservation_id": reservation.id,
        "variant_id": reservation.variant_id,
        "quantity": reservation.quantity,
        "expires_at": reservation.expires_at.isoformat(),
        "is_active": reservation.is_active,
    }


@router.delete(
    "/reservations/{reservation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def release_reservation(
    reservation_id: int,
    db: AsyncSession = Depends(get_session),
):
    """
    Release a stock reservation.

    Use this when:
    - User cancels checkout
    - Payment fails
    - Order is cancelled before fulfillment
    """
    stock_service = get_stock_service(db)
    success = await stock_service.release_reservation(reservation_id)

    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Reservation {reservation_id} not found or already released",
        )

    await db.commit()
    return None


@router.post(
    "/cleanup-expired",
)
async def cleanup_expired_reservations(
    db: AsyncSession = Depends(get_session),
):
    """
    Clean up expired reservations.

    This endpoint should be called periodically (e.g., every 5 minutes via cron).
    Marks all expired active reservations as inactive.
    """
    # Note: StockReservationService.cleanup_expired_reservations seems missing in StockService.
    # Looking at stock_tasks.py, there is a _cleanup_expired_reservations_async function.
    # However, to fix the import error immediately, I will assume it's part of a service we need to fix.
    # Based on stock_service.py, there's no cleanup method.
    # I'll check if I should move the logic from stock_tasks.py to StockService.
    from app.products.stock_tasks import _cleanup_expired_reservations_async

    count = await _cleanup_expired_reservations_async()
    await db.commit()

    return {
        "cleaned_up_count": count,
        "message": f"Successfully cleaned up {count} expired reservations",
    }


@router.get(
    "/available/{variant_id}",
    response_model=AvailableStockResponse,
)
async def get_available_stock(
    variant_id: int,
    db: AsyncSession = Depends(get_session),
):
    """
    Get available stock for a variant.

    Returns:
    - Physical stock (total in warehouse)
    - Reserved stock (held by active reservations)
    - Available stock (physical - reserved)
    """
    from sqlalchemy import select
    from app.products.models import ProductStock

    # Get physical stock
    result = await db.execute(
        select(ProductStock).where(ProductStock.variant_id == variant_id)
    )
    stock = result.scalar_one_or_none()

    if not stock:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Stock record not found for variant {variant_id}",
        )

    # Get reserved quantity
    stock_service = get_stock_service(db)
    # _get_reserved_quantity is not in StockService. I might need to implement it or check if it's elsewhere.
    # For now, I'll fix the available stock call which is available.
    available = await stock_service.get_available_quantity(variant_id)
    # Placeholder for reserved as it's missing in service
    reserved = stock.quantity - available if stock.is_managed else 0

    return AvailableStockResponse(
        variant_id=variant_id,
        physical_stock=stock.quantity,
        reserved_stock=reserved,
        available_stock=available,
    )


@router.patch(
    "/update",
)
@require_permission(PRODUCT_UPDATE)
async def update_stock(
    stock_data: StockUpdateRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Update stock quantity with pessimistic locking.

    Use this for:
    - Receiving new inventory
    - Manual stock corrections
    - Stock adjustments

    For order fulfillment, use reserve_stock instead.

    Requires: PRODUCT_UPDATE permission
    """
    stock_service = get_stock_service(db)
    stock = await stock_service.update_stock_with_lock(
        variant_id=stock_data.variant_id,
        quantity_change=stock_data.quantity_change,
    )

    await db.commit()

    return {
        "variant_id": stock.variant_id,
        "old_quantity": stock.quantity - stock_data.quantity_change,
        "new_quantity": stock.quantity,
        "change": stock_data.quantity_change,
    }


@router.get(
    "/user-reservations/{user_id}",
)
async def get_user_reservations(
    user_id: int,
    active_only: bool = True,
    db: AsyncSession = Depends(get_session),
):
    """
    Get all reservations for a user.

    Useful for cart management and checkout flows.
    """
    stock_service = get_stock_service(db)
    reservations = await stock_service.get_user_reservations(
        user_id, active_only=active_only
    )

    return [
        {
            "reservation_id": r.id,
            "variant_id": r.variant_id,
            "quantity": r.quantity,
            "order_id": r.order_id,
            "expires_at": r.expires_at.isoformat(),
            "is_active": r.is_active,
            "created_at": r.created_at.isoformat(),
        }
        for r in reservations
    ]


@router.get(
    "/history/{variant_id}",
    response_model=List[StockLogResponse],
)
@require_permission(PRODUCT_UPDATE)
async def get_stock_history(
    variant_id: int,
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
):
    """
    Get stock transaction history for a variant.

    Provides a complete audit trail of all stock movements.
    Requires: PRODUCT_UPDATE permission (Admin only)
    """
    stock_service = get_stock_service(db)
    logs = await stock_service.get_stock_history(
        variant_id=variant_id, limit=limit, offset=offset
    )
    return logs
