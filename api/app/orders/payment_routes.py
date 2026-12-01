"""
Payment Order Routes

Handles payment initiation, confirmation, and refund operations.
Integrates with Razorpay and Biggy Points wallet system.
"""

from typing import Optional
from decimal import Decimal
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.profiles.dependencies import get_current_user_profile
from app.core.profile_resolver import ProfileType
from app.users.models import User
from app.profiles.models import EmployeeProfile
from app.orders.models import Order
from app.wallets.wallet_service import WalletService
from app.wallets.ledger_service import LedgerService, InsufficientFundsError
from app.wallets.enums import TransactionType, TransactionReason

router = APIRouter(prefix="/api/v1/payments", tags=["CUSTOMER - ORDERS"])


class PaymentInitiateRequest(BaseModel):
    order_id: str = Field(..., description="Order reference ID")
    amount: Decimal = Field(..., gt=0, description="Payment amount")
    use_points: bool = Field(default=True, description="Attempt Biggy Points first")


class PaymentInitiateResponse(BaseModel):
    payment_method: str  # "POINTS" or "RAZORPAY"
    success: bool
    transaction_id: Optional[str] = None
    razorpay_order_id: Optional[str] = None
    message: str


class PaymentConfirmRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


@router.post(
    "/initiate",
    response_model=PaymentInitiateResponse,
    summary="Initiate order payment",
    description="""
    Initialize payment for an order with intelligent payment method selection.
    
    **Access Control:**
    - **Role Required**: `NORMAL_USER` (Customer)
    - **Scope**: Self-service (user's own orders)
    - **Module**: Order Payment
    
    **Payment Flow:**
    1. **Biggy Points (Priority)**: If `use_points=true` and sufficient balance
       - Immediate deduction from wallet
       - Order marked as PAID
       - Returns success response
    
    2. **Razorpay (Fallback)**: If insufficient points or `use_points=false`
       - Creates Razorpay order
       - Returns `razorpay_order_id` for frontend integration
       - Customer completes payment on Razorpay
       - Confirm via `/payments/confirm` endpoint
    
    **Biggy Points Rate:**
    - 1 Biggy Point = ₹1 INR
    - No convenience fees
    - Instant payment confirmation
    
    **Example Request (Biggy Points):**
    ```json
    {
      "order_id": "ORD-2026-0227-123",
      "amount": 1299.00,
      "use_points": true
    }
    ```
    
    **Example Success Response - Biggy Points (200):**
    ```json
    {
      "payment_method": "POINTS",
      "success": true,
      "transaction_id": "TXN-ORD-2026-0227-123",
      "message": "Payment successful via Biggy Points"
    }
    ```
    
    **Example Response - Razorpay Required (200):**
    ```json
    {
      "payment_method": "RAZORPAY",
      "success": false,
      "razorpay_order_id": "order_razorpay_ORD-2026-0227-123",
      "message": "Proceed with Razorpay payment"
    }
    ```
    
    **Error Responses:**
    - `401` - Not authenticated
    - `404` - Order not found
    - `400` - Invalid order status or amount mismatch
    """,
    responses={
        400: {
            "description": "Bad Request - Invalid order or amount",
            "content": {
                "application/json": {
                    "example": {
                        "error": "Order amount mismatch or invalid order status",
                        "status_code": 400,
                        "path": "/api/v1/payments/initiate",
                    }
                }
            },
        },
        404: {
            "description": "Not Found - Order does not exist",
            "content": {
                "application/json": {
                    "example": {
                        "error": "Order not found",
                        "status_code": 404,
                        "path": "/api/v1/payments/initiate",
                    }
                }
            },
        },
    },
)
async def initiate_payment(
    request: PaymentInitiateRequest,
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
    db: AsyncSession = Depends(get_session),
):
    """
    Initiate payment for an order via Unified Facade.
    """
    from app.orders.order_service import OrderService
    
    order_service = OrderService(db)
    
    # Delegate to unified service logic
    payment_result = await order_service.initiate_unified_payment(
        order_id=request.order_id,
        user_id=current_user.id,
        profile=profile,
        use_points=request.use_points
    )

    return PaymentInitiateResponse(**payment_result)


@router.post("/confirm")
async def confirm_payment(
    request: PaymentConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Confirm Razorpay payment after successful transaction.

    This endpoint verifies the Razorpay signature and updates order status.
    It looks up the order by its Razorpay Order ID for maximum security.
    """
    from app.orders.services.payment_service import OrderPaymentService
    from app.orders.models import Order
    from sqlalchemy import select

    # 1. Lookup order by Razorpay Order ID
    stmt = select(Order).where(Order.razorpay_order_id == request.razorpay_order_id)
    result = await db.execute(stmt)
    order = result.scalar_one_or_none()

    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order with Razorpay ID {request.razorpay_order_id} not found",
        )

    # 2. Verify ownership
    if order.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to confirm this order",
        )

    # 3. Delegate to service for signature verification and state transition
    payment_service = OrderPaymentService(db)
    try:
        updated_order = await payment_service.confirm_payment(
            order_id=order.id,
            user_id=current_user.id,
            razorpay_order_id=request.razorpay_order_id,
            razorpay_payment_id=request.razorpay_payment_id,
            razorpay_signature=request.razorpay_signature,
        )
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    return {
        "success": True,
        "message": "Payment verified and order confirmed",
        "order_number": updated_order.order_number,
        "payment_id": request.razorpay_payment_id,
    }


@router.get("/methods")
async def get_payment_methods(
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
    db: AsyncSession = Depends(get_session),
):
    """
    Get available payment methods for user.
    """
    wallet = None
    balance = 0.0
    if isinstance(profile, EmployeeProfile):
        try:
            wallet = await WalletService.get_employee_wallet(db, profile.id)
            balance = await WalletService.calculate_balance(db, wallet.id)
        except Exception:
            pass

    return {
        "methods": [
            {
                "id": "biggy_points",
                "name": "Biggy Points",
                "available": wallet is not None,
                "balance": float(balance),
            },
            {
                "id": "razorpay",
                "name": "Razorpay (UPI/Card/NetBanking)",
                "available": True,
                "balance": None,
            },
        ]
    }


# NOTE: Razorpay webhook handling has been CONSOLIDATED into routes_webhooks.py
# Endpoint: POST /webhooks/razorpay
# That handler uses PaymentWebhookHandler with full signature verification,
# IP allowlist, idempotency checks and WebhookLog audit trail.
# Do NOT add a second webhook endpoint here — it would cause double-processing.
