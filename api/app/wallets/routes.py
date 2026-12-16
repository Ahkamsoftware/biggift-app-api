"""
Wallet API Routes

Endpoints for wallet operations:
- Vendor: Purchase vouchers, allocate to employees
- Employee: Check balance, view transactions
- Admin: View audit trails
"""

from app.auth.dependencies import require_user_types
from typing import List
from typing import Optional
from datetime import datetime
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field

from app.core.dependencies import (
    get_session,
    get_current_user,
    get_current_user_profile,
)
from app.users.models import User
from app.users.enums import UserType
from app.core.profile_resolver import ProfileType
from app.wallets.wallet_service import (
    WalletService,
    WalletNotFoundError,
    WalletInactiveError,
)
from app.wallets.ledger_service import (
    LedgerService,
    InsufficientFundsError,
    DuplicateTransactionError,
)
from app.wallets.request_service import wallet_request_service
from app.wallets.funding_service import FundingService
from app.orders.payment_service import payment_gateway_service
from app.wallets.spend_service import SpendService
from app.wallets.enums import WalletType, TransactionType, TransactionReason
from app.core.idempotency import get_idempotency_key, idempotency_manager
from app.core.ratelimit import rate_limit
from app.core.config import settings

router = APIRouter(prefix="/wallet", tags=["VENDOR - WALLET"])


# Request/Response Models
class PurchaseVouchersRequest(BaseModel):
    amount: Decimal = Field(..., gt=0, description="Amount of vouchers to purchase")
    payment_reference: str = Field(..., description="Payment gateway transaction ID")
    metadata: Optional[dict] = Field(None, description="Additional payment metadata")


class AllocateToEmployeeRequest(BaseModel):
    employee_id: int = Field(..., description="Employee profile ID")
    amount: Decimal = Field(..., gt=0, description="Amount to allocate")
    campaign_id: Optional[str] = Field(None, description="Campaign or batch ID")
    expiry_date: Optional[datetime] = Field(
        None, description="Expiry date for allocation"
    )
    metadata: Optional[dict] = Field(None, description="Additional metadata")


class BulkAllocateRequest(BaseModel):
    employee_ids: list[int] = Field(
        ..., min_length=1, max_length=1000, description="List of employee profile IDs"
    )
    amount_per_employee: Decimal = Field(
        ..., gt=0, description="Amount to give each employee"
    )
    campaign_id: Optional[str] = Field(None, description="Campaign or batch ID")
    expiry_date: Optional[datetime] = Field(
        None, description="Expiry date for allocation"
    )
    metadata: Optional[dict] = Field(None, description="Additional metadata")


class CheckoutRequest(BaseModel):
    order_reference: str = Field(..., description="Order ID or cart reference")
    order_amount: Decimal = Field(..., gt=0, description="Total order amount")
    idempotency_key: str = Field(
        ..., description="Unique key to prevent duplicate charges"
    )
    metadata: Optional[dict] = Field(
        None, description="Order metadata (items, IP, etc.)"
    )


class RefundRequest(BaseModel):
    order_reference: str = Field(..., description="Original order ID")
    refund_amount: Decimal = Field(..., gt=0, description="Amount to refund")
    refund_reason: str = Field(..., description="Reason for refund")
    metadata: Optional[dict] = Field(None, description="Additional metadata")


class VoucherPurchaseRequestCreate(BaseModel):
    amount: Decimal = Field(..., gt=0)
    payment_reference: Optional[str] = None


class VoucherPurchaseRequestProcess(BaseModel):
    status: str = Field(..., pattern="^(approved|rejected)$")
    admin_notes: Optional[str] = None


class TopUpRequest(BaseModel):
    amount: Decimal = Field(..., gt=0)


class TopUpConfirm(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    employee_splits: Optional[list[dict]] = Field(
        None,
        description="Optional: Split purchased points to employees immediately. Format: [{'employee_id': int, 'amount': Decimal}, ...]",
    )


class AdminDirectCreditRequest(BaseModel):
    vendor_id: int
    amount: Decimal = Field(..., gt=0)
    reference: Optional[str] = Field(
        None, description="Manual entry or invoice reference"
    )
    notes: Optional[str] = None


class TopUpInitiateRequest(BaseModel):
    amount: Decimal = Field(..., gt=0)
    metadata: Optional[dict] = None


class VoucherRedeemRequest(BaseModel):
    code: str = Field(..., min_length=12, max_length=20)


class EmployeeAllocationRequest(BaseModel):
    employee_user_id: int
    amount: Decimal = Field(..., gt=0)
    campaign_id: Optional[str] = None
    expiry_date: Optional[datetime] = None
    notes: Optional[str] = None


class BulkEmployeeAllocationRequest(BaseModel):
    employee_user_ids: List[int] = Field(..., min_length=1, max_length=1000)
    amount_per_employee: Decimal = Field(..., gt=0)
    campaign_id: Optional[str] = None
    expiry_date: Optional[datetime] = None
    notes: Optional[str] = None


class VoucherGenerateRequest(BaseModel):
    amount: Decimal = Field(..., gt=0)
    count: int = Field(..., gt=0, le=100)
    expiry_date: Optional[datetime] = None


class VoucherTrackerMetrics(BaseModel):
    vendor_id: Optional[int] = None  # None = all clients (platform admin view)
    # Points (from employee wallet ledgers)
    total_issued: Decimal
    total_redeemed: Decimal
    remaining: Decimal
    active_employees: int
    # Voucher codes
    total_generated: int
    vouchers_redeemed: int
    usage_rate: float
    expiring_soon_count: int


# Vendor Endpoints
@router.get("/vendor/balance")
async def get_vendor_balance(
    vendor_id: Optional[int] = Query(
        None, description="Vendor ID (Platform Admin only)"
    ),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """Get the current balance for the vendor's wallet."""
    platform_admin = current_user.user_type in (UserType.SUPER_ADMIN, UserType.ADMIN)
    if not platform_admin and current_user.user_type != UserType.VENDOR_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins or Vendor Admins can check organization balance",
        )

    # Use provided vendor_id if Platform Admin, else use profile's vendor_id
    target_vendor_id = (
        vendor_id
        if platform_admin and vendor_id
        else getattr(profile, "vendor_id", None)
    )

    if not target_vendor_id:
        raise HTTPException(
            status_code=400,
            detail="Vendor context missing or vendor_id required for Platform Admin",
        )

    try:
        wallet = await WalletService.get_vendor_wallet(db, target_vendor_id)
    except WalletNotFoundError:
        # No wallet yet (created on approval, or on the first purchase/top-up):
        # nothing has been funded, so the balance is zero. Read-only: no write here.
        return {
            "vendor_id": target_vendor_id,
            "balance": 0.0,
            "currency": "INR",
            "status": "NOT_CREATED",
        }

    return {
        "vendor_id": target_vendor_id,
        "balance": float(wallet.balance),
        "currency": "INR",
        "status": wallet.status,
    }


# Vendor Endpoints
@router.post(
    "/purchase",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_user_types("SUPER_ADMIN", "ADMIN")), Depends(rate_limit(10, 60))],
)
async def purchase_vouchers(
    request: PurchaseVouchersRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
    idempotency_key: str = Depends(get_idempotency_key),
):
    """
    Record an offline payment and credit a client's wallet (platform admins only).

    This endpoint credits the wallet without verifying any payment, so it must never be
    open to client admins: they could mint balance with a made-up payment_reference.
    Clients top up through /top-up/initiate + /top-up/confirm (Razorpay-verified) or
    raise a /requests entry for an admin to approve.
    """
    if idempotency_manager.is_processed(idempotency_key):
        return {"status": "already_processed", "message": "Transaction already handled"}

    if current_user.user_type not in [UserType.SUPER_ADMIN, UserType.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only platform admins can record a wallet purchase. Use top-up or a purchase request.",
        )

    vendor_id = request.metadata.get("vendor_id") if request.metadata else None
    if not vendor_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Platform admin must specify vendor_id in metadata",
        )

    if not vendor_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User profile not associated with a vendor",
        )

    try:
        result = await FundingService.purchase_vouchers(
            db=db,
            vendor_id=vendor_id,
            amount=request.amount,
            payment_reference=request.payment_reference,
            created_by=current_user.id,
            metadata=request.metadata,
        )

        await db.commit()
        idempotency_manager.mark_as_processed(idempotency_key)
        return result

    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post(
    "/allocate",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_user_types("ADMIN", "VENDOR_ADMIN")), Depends(rate_limit(10, 60))],
)
async def allocate_to_employee_old(
    request: AllocateToEmployeeRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
    idempotency_key: str = Depends(get_idempotency_key),
):
    """Allocate Biggy Points to employee (Vendor Admin only)."""
    if idempotency_manager.is_processed(idempotency_key):
        return {"status": "already_processed", "message": "Allocation already handled"}

    if current_user.user_type not in [UserType.ADMIN, UserType.VENDOR_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins or Vendor Admins can allocate points",
        )

    vendor_id = getattr(profile, "vendor_id", None)
    if not vendor_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User profile not associated with a vendor",
        )

    try:
        result = await FundingService.allocate_to_employee(
            db=db,
            vendor_id=vendor_id,
            employee_id=request.employee_id,
            amount=request.amount,
            created_by=current_user.id,
            campaign_id=request.campaign_id,
            expiry_date=request.expiry_date,
            metadata=request.metadata,
        )

        await db.commit()
        idempotency_manager.mark_as_processed(idempotency_key)
        return result

    except InsufficientFundsError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=str(e))
    except ValueError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post(
    "/allocate/bulk",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_user_types("ADMIN", "VENDOR_ADMIN")), Depends(rate_limit(5, 60))],
)
async def bulk_allocate(
    request: BulkAllocateRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
    idempotency_key: str = Depends(get_idempotency_key),
):
    """Bulk allocate Biggy Points (Vendor Admin only)."""
    if idempotency_manager.is_processed(idempotency_key):
        return {
            "status": "already_processed",
            "message": "Bulk allocation already handled",
        }

    if current_user.user_type not in [UserType.ADMIN, UserType.VENDOR_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins or Vendor Admins can perform bulk allocation",
        )

    vendor_id = getattr(profile, "vendor_id", None)
    if not vendor_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User profile not associated with a vendor",
        )

    try:
        result = await FundingService.bulk_allocate_to_employees(
            db=db,
            vendor_id=vendor_id,
            employee_ids=request.employee_ids,
            amount_per_employee=request.amount_per_employee,
            created_by=current_user.id,
            campaign_id=request.campaign_id,
            expiry_date=request.expiry_date,
            metadata=request.metadata,
        )

        await db.commit()
        idempotency_manager.mark_as_processed(idempotency_key)
        return result

    except InsufficientFundsError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=str(e))
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


# Employee Endpoints
@router.get("/balance")
async def get_balance(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """Get employee's current balance and transaction summary."""
    if current_user.user_type != UserType.VENDOR_EMPLOYEE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Employees can access their balance",
        )

    try:
        # Employees onboarded without a wallet get one on first view (was a 404).
        await WalletService.get_or_create_employee_wallet(db, profile.id)
        await db.commit()
        result = await SpendService.get_employee_balance(
            db=db,
            employee_id=profile.id,
        )

        return result

    except WalletNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post(
    "/checkout",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_user_types("VENDOR_EMPLOYEE")), Depends(rate_limit(10, 60))],
)
async def checkout(
    request: CheckoutRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """Process employee checkout (spend Biggy Points)."""
    idempotency_key = request.idempotency_key
    if idempotency_manager.is_processed(idempotency_key):
        return {"status": "already_processed", "message": "Checkout already handled"}

    if current_user.user_type != UserType.VENDOR_EMPLOYEE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Employees can perform checkout with wallet",
        )

    try:
        result = await SpendService.process_checkout(
            db=db,
            employee_id=profile.id,
            order_amount=request.order_amount,
            order_reference=request.order_reference,
            created_by=current_user.id,
            idempotency_key_base=request.idempotency_key,
            metadata=request.metadata,
        )

        await db.commit()
        idempotency_manager.mark_as_processed(idempotency_key)
        return result

    except DuplicateTransactionError as e:
        await db.rollback()
        return {"status": "already_processed", "message": str(e)}
    except InsufficientFundsError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=str(e))
    except WalletInactiveError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post("/refund", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_user_types("ADMIN", "VENDOR_ADMIN"))])
async def refund_order(
    request: RefundRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    idempotency_key: str = Depends(get_idempotency_key),
):
    """Refund order (return Biggy Points to employee)."""
    if idempotency_manager.is_processed(idempotency_key):
        return {"status": "already_processed", "message": "Refund already handled"}

    if current_user.user_type not in [UserType.ADMIN, UserType.VENDOR_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins can process manual refunds",
        )

    try:
        from app.orders.models import Order
        from app.profiles.models import EmployeeProfile

        result_query = await db.execute(
            select(Order).where(Order.order_number == request.order_reference)
        )
        order = result_query.scalar_one_or_none()

        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
            )

        result_profile = await db.execute(
            select(EmployeeProfile).where(EmployeeProfile.user_id == order.user_id)
        )
        emp_profile = result_profile.scalar_one_or_none()

        if not emp_profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Employee profile not found for this order",
            )

        result = await SpendService.refund_order(
            db=db,
            employee_id=emp_profile.id,
            order_reference=request.order_reference,
            refund_amount=request.refund_amount,
            created_by=current_user.id,
            refund_reason=request.refund_reason,
            metadata=request.metadata,
        )

        await db.commit()
        idempotency_manager.mark_as_processed(idempotency_key)
        return result

    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/transactions")
async def get_transactions(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    vendor_id: Optional[int] = Query(None, description="Platform admins: limit to one client"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """
    Ledger entries, scoped by role:
      * employee      - their own wallet
      * client admin  - every wallet of their company (company + employees)
      * platform admin - every client, or one with ?vendor_id=
    (Only employees were allowed before, so the admin Voucher Transactions
    screen and the client wallet view got 403.)
    """
    from app.wallets.ledger import LedgerEntry
    from app.wallets.models import Wallet

    query = select(LedgerEntry, Wallet).join(Wallet, Wallet.id == LedgerEntry.wallet_id)
    if current_user.user_type == UserType.VENDOR_EMPLOYEE:
        try:
            own = await WalletService.get_or_create_employee_wallet(db, profile.id)
        except WalletNotFoundError as e:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
        query = query.where(LedgerEntry.wallet_id == own.id)
    elif current_user.user_type == UserType.VENDOR_ADMIN:
        own_vendor_id = getattr(profile, "vendor_id", None)
        if not own_vendor_id:
            raise HTTPException(status_code=400, detail="Vendor context not found")
        query = query.where(Wallet.vendor_id == own_vendor_id)
    elif current_user.user_type in (UserType.SUPER_ADMIN, UserType.ADMIN):
        if vendor_id is not None:
            query = query.where(Wallet.vendor_id == vendor_id)
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not allowed to view wallet transactions",
        )

    if start_date:
        query = query.where(LedgerEntry.created_at >= start_date)
    if end_date:
        query = query.where(LedgerEntry.created_at <= end_date)
    rows = (
        await db.execute(
            query.order_by(LedgerEntry.created_at.desc(), LedgerEntry.id.desc())
            .limit(limit)
            .offset(offset)
        )
    ).all()

    transactions = [
        {
            "id": t.id,
            "transaction_id": t.transaction_id,
            "type": t.type,
            "amount": t.amount,
            "reason": t.reason,
            "reference": t.reference,
            "created_at": t.created_at,
            "wallet_type": w.wallet_type,
            "vendor_id": w.vendor_id,
            "employee_id": w.employee_id,
        }
        for t, w in rows
    ]
    return {"transactions": transactions, "count": len(transactions)}


@router.get("/vendors/employees/{employee_id}/history")
async def get_vendor_employee_history(
    employee_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """Get detailed history for a specific employee (Vendor Admin only)."""
    if current_user.user_type not in [
        UserType.SUPER_ADMIN,
        UserType.ADMIN,
        UserType.VENDOR_ADMIN,
    ]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions to view employee history",
        )

    vendor_id = getattr(profile, "vendor_id", None)

    try:
        if current_user.user_type == UserType.VENDOR_ADMIN:
            from app.profiles.models import EmployeeProfile

            result = await db.execute(
                select(EmployeeProfile).where(EmployeeProfile.id == employee_id)
            )
            emp = result.scalar_one_or_none()
            if not emp or emp.vendor_id != vendor_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Employee does not belong to your organization",
                )

        result = await SpendService.get_employee_balance(
            db=db,
            employee_id=employee_id,
        )

        return result

    except HTTPException:
        raise
    except WalletNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/audit/{transaction_id}")
async def trace_transaction(
    transaction_id: str,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Trace transaction by ID (Admin/Vendor Admin only)."""
    if current_user.user_type not in [UserType.ADMIN, UserType.VENDOR_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins or Vendor Admins can trace transactions",
        )

    try:
        entries = await LedgerService.trace_transaction(db, transaction_id)

        return {
            "transaction_id": transaction_id,
            "entries": [
                {
                    "id": e.id,
                    "wallet_id": e.wallet_id,
                    "vendor_id": e.vendor_id,
                    "type": e.type,
                    "amount": e.amount,
                    "reason": e.reason,
                    "reference": e.reference,
                    "metadata": e.metadata,
                    "created_at": e.created_at,
                    "created_by": e.created_by,
                }
                for e in entries
            ],
            "count": len(entries),
        }

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post("/requests", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_user_types("VENDOR_ADMIN"))])
async def create_purchase_request(
    request_data: VoucherPurchaseRequestCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """Vendor Admin requests point purchase."""
    if current_user.user_type != UserType.VENDOR_ADMIN:
        raise HTTPException(
            status_code=403, detail="Only Vendor Admins can request purchases"
        )

    vendor_id = getattr(profile, "vendor_id", None)
    if not vendor_id:
        raise HTTPException(status_code=400, detail="Vendor context missing")

    request = await wallet_request_service.create_purchase_request(
        db=db,
        vendor_id=vendor_id,
        amount=request_data.amount,
        requested_by_id=current_user.id,
        payment_reference=request_data.payment_reference,
    )
    await db.commit()
    return request


@router.get("/requests/me")
async def get_my_purchase_requests(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """Vendor Admin views their own requests."""
    if current_user.user_type != UserType.VENDOR_ADMIN:
        raise HTTPException(status_code=403, detail="Access denied")

    vendor_id = getattr(profile, "vendor_id", None)
    if not vendor_id:
        raise HTTPException(status_code=400, detail="Vendor context missing")
    return await wallet_request_service.get_vendor_requests(db, vendor_id)


@router.get("/requests/pending")
async def get_pending_purchase_requests(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Platform Admin views all pending requests."""
    if current_user.user_type not in (UserType.ADMIN, UserType.SUPER_ADMIN):
        raise HTTPException(status_code=403, detail="Platform Admin access required")

    return await wallet_request_service.get_all_pending_requests(db)


@router.patch("/requests/{request_id}/process", dependencies=[Depends(require_user_types("SUPER_ADMIN", "ADMIN"))])
async def process_purchase_request(
    request_id: int,
    process_data: VoucherPurchaseRequestProcess,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Platform Admin approves/rejects a purchase request."""
    if current_user.user_type not in (UserType.ADMIN, UserType.SUPER_ADMIN):
        raise HTTPException(status_code=403, detail="Platform Admin access required")

    try:
        request = await wallet_request_service.process_request(
            db=db,
            request_id=request_id,
            status=process_data.status,
            processed_by_id=current_user.id,
            admin_notes=process_data.admin_notes,
        )
        await db.commit()
        return request
    except ValueError as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/admin/credit", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_user_types("SUPER_ADMIN", "ADMIN"))])
async def admin_direct_credit(
    request: AdminDirectCreditRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Super Admin credits vendor wallet directly (no payment)."""
    if current_user.user_type not in [UserType.SUPER_ADMIN, UserType.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Platform Admins can provide direct credit",
        )

    try:
        result = await FundingService.admin_direct_credit(
            db=db,
            vendor_id=request.vendor_id,
            amount=request.amount,
            reference=request.reference or "",
            created_by=current_user.id,
            metadata={"notes": request.notes} if request.notes else None,
        )
        await db.commit()
        return result
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/top-up/initiate", dependencies=[Depends(require_user_types("VENDOR_ADMIN", "VENDOR_EMPLOYEE"))])
async def initiate_top_up(
    request: TopUpInitiateRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Initiate top-up for Vendor Admin or Employee."""
    if current_user.user_type not in [UserType.VENDOR_ADMIN, UserType.VENDOR_EMPLOYEE]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Vendor Admins or Employees can top up",
        )

    try:
        result = await FundingService.initiate_top_up(
            db=db,
            amount=request.amount,
            user_id=current_user.id,
            user_type=current_user.user_type.value,
            metadata=request.metadata,
        )
        # The browser needs the public key id to open Razorpay Checkout
        return {**result, "razorpay_key": settings.KEY_ID}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/top-up/confirm", dependencies=[Depends(require_user_types("VENDOR_ADMIN", "VENDOR_EMPLOYEE"))])
async def confirm_top_up(
    confirm_data: TopUpConfirm,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """Verify Razorpay payment and credit wallet (Vendor or Employee)."""
    try:
        # 1. Verify the checkout signature: proves Razorpay issued this
        #    payment id for this order id.
        if not await payment_gateway_service.verify_payment_signature(
            confirm_data.razorpay_order_id,
            confirm_data.razorpay_payment_id,
            confirm_data.razorpay_signature,
        ):
            raise HTTPException(status_code=400, detail="Payment verification failed")

        # 2. Get Order Details from Gateway
        order_payments = await payment_gateway_service.get_order_payments(
            confirm_data.razorpay_order_id
        )
        if not order_payments or not order_payments.get("items"):
            raise HTTPException(status_code=400, detail="No payments found for order")

        payment = next(
            (
                p
                for p in order_payments["items"]
                if p.get("id") == confirm_data.razorpay_payment_id
            ),
            None,
        )
        if payment is None:
            raise HTTPException(status_code=400, detail="Payment does not belong to this order")
        if payment.get("status") not in ("captured", "authorized"):
            raise HTTPException(
                status_code=400,
                detail=f"Payment is not complete (status: {payment.get('status')})",
            )

        # The order was created for a specific user in /top-up/initiate
        order_user = (payment.get("notes") or {}).get("user_id")
        if order_user is not None and str(order_user) != str(current_user.id):
            raise HTTPException(status_code=403, detail="This payment belongs to another account")

        amount_paise = payment["amount"]
        amount = Decimal(amount_paise) / 100

        # 3. Determine target wallet based on user type
        if current_user.user_type == UserType.VENDOR_ADMIN:
            vendor_id = getattr(profile, "vendor_id", None)
            if not vendor_id:
                raise HTTPException(status_code=400, detail="Vendor profile not found")

            result = await FundingService.vendor_top_up(
                db=db,
                vendor_id=vendor_id,
                amount=amount,
                payment_reference=confirm_data.razorpay_payment_id,
                created_by=current_user.id,
                metadata={
                    "razorpay_order_id": confirm_data.razorpay_order_id,
                    "razorpay_payment_id": confirm_data.razorpay_payment_id,
                },
            )

            # 4. Handle Employee Splits (Optional)
            if confirm_data.employee_splits:
                split_results = []
                for split in confirm_data.employee_splits:
                    emp_id = split.get("employee_id")
                    user_id = split.get(
                        "user_id"
                    )  # Support user_id if employee_id not provided
                    split_amount = Decimal(str(split.get("amount", 0)))

                    if not emp_id and user_id:
                        # Resolve employee_id from user_id
                        from app.profiles.models import EmployeeProfile

                        emp_query = await db.execute(
                            select(EmployeeProfile).where(
                                EmployeeProfile.user_id == user_id,
                                EmployeeProfile.vendor_id == vendor_id,
                            )
                        )
                        emp_profile = emp_query.scalar_one_or_none()
                        if emp_profile:
                            emp_id = emp_profile.id

                    if not emp_id or split_amount <= 0:
                        split_results.append(
                            {
                                "employee_id": emp_id,
                                "user_id": user_id,
                                "amount": float(split_amount),
                                "status": "failed",
                                "error": "Employee not found in your organisation"
                                if not emp_id
                                else "Amount must be greater than zero",
                            }
                        )
                        continue

                    if emp_id and split_amount > 0:
                        try:
                            allocation = await FundingService.allocate_to_employee(
                                db=db,
                                vendor_id=vendor_id,
                                employee_id=emp_id,
                                amount=split_amount,
                                created_by=current_user.id,
                                campaign_id=f"split_{confirm_data.razorpay_payment_id}",
                                metadata={"source": "top-up-split"},
                            )
                            split_results.append(
                                {
                                    "employee_id": emp_id,
                                    "user_id": user_id,
                                    "amount": float(split_amount),
                                    "status": "success",
                                    "transaction_id": allocation["transaction_id"],
                                }
                            )
                        except Exception as e:
                            split_results.append(
                                {
                                    "employee_id": emp_id,
                                    "user_id": user_id,
                                    "amount": float(split_amount),
                                    "status": "failed",
                                    "error": str(e),
                                }
                            )

                result["splits"] = split_results
                # Update final vendor balance in result
                await db.refresh(profile)  # Assuming profile is VendorProfile
                # Wait, profile might not be the latest if we didn't refresh vendor wallet
                # But FundingService.vendor_top_up already returned it.
                # Let's re-fetch vendor wallet balance
                vendor_wallet = await WalletService.get_vendor_wallet(db, vendor_id)
                result["vendor_final_balance"] = vendor_wallet.balance

        elif current_user.user_type == UserType.VENDOR_EMPLOYEE:
            employee_id = getattr(profile, "id", None)
            if not employee_id:
                raise HTTPException(
                    status_code=400, detail="Employee profile not found"
                )

            result = await FundingService.personal_top_up(
                db=db,
                employee_id=employee_id,
                amount=amount,
                payment_reference=confirm_data.razorpay_payment_id,
                created_by=current_user.id,
                metadata={
                    "razorpay_order_id": confirm_data.razorpay_order_id,
                    "razorpay_payment_id": confirm_data.razorpay_payment_id,
                },
            )
        else:
            raise HTTPException(
                status_code=403, detail="Unsuitable user type for top-up"
            )

        await db.commit()
        return result

    except HTTPException:
        await db.rollback()
        raise
    except DuplicateTransactionError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This payment has already been processed",
        )
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/vouchers/generate", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_user_types("ADMIN", "VENDOR_ADMIN"))])
async def generate_vouchers(
    request_data: VoucherGenerateRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """Vendor Admin generates a batch of voucher codes."""
    if current_user.user_type not in [UserType.ADMIN, UserType.VENDOR_ADMIN]:
        raise HTTPException(status_code=403, detail="Only Admins can generate vouchers")

    vendor_id = getattr(profile, "vendor_id", None)
    if not vendor_id:
        raise HTTPException(status_code=400, detail="Vendor context missing")

    try:
        vouchers = await WalletService.create_vouchers(
            db=db,
            vendor_id=vendor_id,
            amount=request_data.amount,
            count=request_data.count,
            expiry_date=request_data.expiry_date,
        )
        await db.commit()
        return {
            "vendor_id": vendor_id,
            "count": len(vouchers),
            "vouchers": [
                {"code": v.code, "amount": v.amount, "expiry_date": v.expiry_date}
                for v in vouchers
            ],
        }
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/vouchers/redeem", status_code=status.HTTP_200_OK, dependencies=[Depends(require_user_types("VENDOR_EMPLOYEE"))])
async def redeem_voucher(
    request_data: VoucherRedeemRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """Employee redeems a voucher code."""
    if current_user.user_type != UserType.VENDOR_EMPLOYEE:
        raise HTTPException(
            status_code=403, detail="Only Employees can redeem vouchers"
        )

    employee_id = getattr(profile, "id", None)
    if not employee_id:
        raise HTTPException(status_code=400, detail="Employee profile not found")

    try:
        wallet = await WalletService.redeem_voucher(
            db=db,
            user_id=current_user.id,
            employee_id=employee_id,
            code=request_data.code,
        )
        await db.commit()

        # Get new balance
        balance = await WalletService.calculate_balance(db, wallet.id)

        return {
            "status": "success",
            "message": "Voucher redeemed successfully",
            "new_balance": float(balance),
        }
    except ValueError as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get(
    "/tracker/metrics",
    response_model=VoucherTrackerMetrics,
    summary="Get voucher tracker metrics",
)
async def get_voucher_tracker_metrics(
    vendor_id: Optional[int] = Query(None, description="Platform admins: limit to one client"),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """
    Voucher and points metrics. A client admin gets their own company; platform
    admins get every client, or one with ?vendor_id= (the admin Voucher
    Transactions screen used to get 403 here).
    """
    if current_user.user_type in (UserType.SUPER_ADMIN, UserType.ADMIN):
        return await WalletService.get_voucher_tracker_metrics(db, vendor_id)
    if current_user.user_type != UserType.VENDOR_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only client admins and platform admins can access tracker metrics",
        )
    own_vendor_id = getattr(profile, "vendor_id", None)
    if not own_vendor_id:
        raise HTTPException(status_code=400, detail="Vendor context not found")
    return await WalletService.get_voucher_tracker_metrics(db, own_vendor_id)


@router.post("/vendor/allocate", tags=["VENDOR - WALLET"], dependencies=[Depends(require_user_types("VENDOR_ADMIN"))])
async def allocate_to_employee(
    request: EmployeeAllocationRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """Vendor Admin manually allocates points to an employee from their own wallet balance."""
    if current_user.user_type != UserType.VENDOR_ADMIN:
        raise HTTPException(
            status_code=403, detail="Only Vendor Admins can allocate points"
        )

    vendor_id = getattr(profile, "vendor_id", None)
    if not vendor_id:
        raise HTTPException(status_code=400, detail="Vendor context not found")

    # Look up employee profile from user_id
    from app.profiles.models import EmployeeProfile

    res = await db.execute(
        select(EmployeeProfile.id).where(
            EmployeeProfile.user_id == request.employee_user_id,
            EmployeeProfile.vendor_id == vendor_id,
        )
    )
    employee_profile_id = res.scalar_one_or_none()
    if not employee_profile_id:
        raise HTTPException(
            status_code=400,
            detail="Employee not found or doesn't belong to your vendor",
        )

    try:
        result = await FundingService.allocate_to_employee(
            db=db,
            vendor_id=vendor_id,
            employee_id=employee_profile_id,
            amount=request.amount,
            created_by=current_user.id,
            campaign_id=request.campaign_id,
            expiry_date=request.expiry_date,
            metadata={"notes": request.notes} if request.notes else None,
        )
        await db.commit()
        return result
    except InsufficientFundsError as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/vendor/bulk-allocate", tags=["VENDOR - WALLET"], dependencies=[Depends(require_user_types("VENDOR_ADMIN"))])
async def bulk_allocate_to_employees(
    request: BulkEmployeeAllocationRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
):
    """Vendor Admin manually allocates points to multiple employees in bulk."""
    if current_user.user_type != UserType.VENDOR_ADMIN:
        raise HTTPException(
            status_code=403, detail="Only Vendor Admins can allocate points"
        )

    vendor_id = getattr(profile, "vendor_id", None)
    if not vendor_id:
        raise HTTPException(status_code=400, detail="Vendor context not found")

    # Look up employee profile IDs from user_ids
    from app.profiles.models import EmployeeProfile

    res = await db.execute(
        select(EmployeeProfile.id).where(
            EmployeeProfile.user_id.in_(request.employee_user_ids),
            EmployeeProfile.vendor_id == vendor_id,
        )
    )
    employee_profile_ids = res.scalars().all()
    if not employee_profile_ids:
        raise HTTPException(
            status_code=400,
            detail="None of the given users are employees of your organization",
        )

    try:
        result = await FundingService.bulk_allocate_to_employees(
            db=db,
            vendor_id=vendor_id,
            employee_ids=list(employee_profile_ids),
            amount_per_employee=request.amount_per_employee,
            created_by=current_user.id,
            campaign_id=request.campaign_id,
            expiry_date=request.expiry_date,
            metadata={"notes": request.notes} if request.notes else None,
        )
        await db.commit()
        return result
    except InsufficientFundsError as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
