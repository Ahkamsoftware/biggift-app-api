"""
Voucher and Wallet Public Routes

Endpoints for normal users to interact with their wallet and vouchers.
"""

from typing import List, Optional
from decimal import Decimal
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, Field

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.profiles.dependencies import get_current_user_profile
from app.core.profile_resolver import ProfileType
from app.users.models import User
from app.profiles.models import EmployeeProfile
from app.wallets.models import Wallet, Voucher
from app.wallets.wallet_service import WalletService, WalletType
from app.wallets.ledger_service import LedgerService
from app.wallets.enums import TransactionType, TransactionReason

router = APIRouter(prefix="/api/v1/wallets", tags=["CUSTOMER - WALLET"])


class WalletBalanceResponse(BaseModel):
    wallet_id: int
    balance: Decimal
    currency: str = "INR"
    user_id: int


class TransactionResponse(BaseModel):
    id: int
    amount: Decimal
    transaction_type: str
    reason: str
    description: Optional[str]
    created_at: datetime
    balance_after: Decimal


class VoucherRedeemRequest(BaseModel):
    code: str = Field(..., min_length=12, max_length=20)


class VoucherResponse(BaseModel):
    code: str
    amount: Decimal
    status: str
    redeemed_at: Optional[datetime]


@router.get(
    "/balance",
    response_model=WalletBalanceResponse,
    summary="Get wallet balance",
    description="Retrieve current Biggy Points balance for the authenticated user.",
)
async def get_balance(
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
    db: AsyncSession = Depends(get_session),
):
    """
    Get current user's wallet balance.
    """
    # Resolve employee profile
    if not isinstance(profile, EmployeeProfile):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Wallet access requires an employee profile.",
        )

    try:
        wallet = await WalletService.get_employee_wallet(db, profile.id)
        balance = await WalletService.calculate_balance(db, wallet.id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet not found. Contact support.",
        )

    return WalletBalanceResponse(
        wallet_id=wallet.id, balance=balance, user_id=current_user.id
    )


@router.get("/transactions", response_model=List[TransactionResponse])
async def get_transactions(
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
    db: AsyncSession = Depends(get_session),
):
    """Get wallet transaction history."""
    # Resolve employee profile
    if not isinstance(profile, EmployeeProfile):
        return []

    try:
        wallet = await WalletService.get_employee_wallet(db, profile.id)
    except Exception:
        return []

    entries = await LedgerService.get_transaction_history(
        db=db, wallet_id=wallet.id, limit=limit
    )

    return [
        TransactionResponse(
            id=entry.id,
            amount=entry.amount,
            transaction_type=entry.transaction_type.value,
            reason=entry.reason.value,
            description=entry.description,
            created_at=entry.created_at,
            balance_after=entry.balance_after,
        )
        for entry in entries
    ]


@router.post("/redeem", response_model=VoucherResponse)
async def redeem_voucher(
    request: VoucherRedeemRequest,
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
    db: AsyncSession = Depends(get_session),
):
    """Redeem a voucher code to the wallet."""
    # Find voucher
    result = await db.execute(
        select(Voucher).where(Voucher.code == request.code.upper())
    )
    voucher = result.scalar_one_or_none()

    if not voucher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Invalid voucher code"
        )

    if voucher.is_redeemed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Voucher already redeemed"
        )

    if voucher.expiry_date and voucher.expiry_date < datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Voucher has expired"
        )

    # Resolve employee profile
    if not isinstance(profile, EmployeeProfile):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Voucher redemption requires an employee profile.",
        )

    # Get or create wallet
    try:
        wallet = await WalletService.get_employee_wallet(db, profile.id)
    except Exception:
        # Create wallet if it doesn't exist
        wallet = await WalletService.create_wallet(
            db=db,
            wallet_type=WalletType.EMPLOYEE,
            vendor_id=profile.vendor_id,
            employee_id=profile.id,
        )

    # Add balance
    await LedgerService.create_ledger_entry(
        db=db,
        wallet_id=wallet.id,
        type=TransactionType.CREDIT,
        amount=voucher.amount,
        reason=TransactionReason.VOUCHER_REDEMPTION,
        reference=f"VOUCHER:{voucher.code}",
        created_by=current_user.id,
        idempotency_key=f"redeem_{voucher.code}_{current_user.id}",
        extra_data={"voucher_id": voucher.id},
    )

    # Mark voucher as redeemed
    voucher.is_redeemed = True
    voucher.redeemed_by_id = current_user.id
    voucher.redeemed_at = datetime.utcnow()

    await db.commit()
    await db.refresh(voucher)

    return VoucherResponse(
        code=voucher.code,
        amount=voucher.amount,
        status="REDEEMED" if voucher.is_redeemed else "ACTIVE",
        redeemed_at=voucher.redeemed_at,
    )


@router.post("/pay")
async def pay_with_points(
    amount: Decimal,
    order_id: str,
    current_user: User = Depends(get_current_user),
    profile: ProfileType = Depends(get_current_user_profile),
    db: AsyncSession = Depends(get_session),
):
    """Pay for an order using Biggy Points."""
    # Resolve employee profile
    if not isinstance(profile, EmployeeProfile):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Payments require an employee profile.",
        )

    try:
        wallet = await WalletService.get_employee_wallet(db, profile.id)
        balance = await WalletService.calculate_balance(db, wallet.id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Wallet not found"
        )

    if balance < amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Insufficient balance"
        )

    # Deduct from wallet
    entry = await LedgerService.create_ledger_entry(
        db=db,
        wallet_id=wallet.id,
        type=TransactionType.DEBIT,
        amount=amount,
        reason=TransactionReason.ORDER_PAYMENT,
        reference=order_id,
        created_by=current_user.id,
        idempotency_key=f"pay_{order_id}_{current_user.id}_{int(datetime.utcnow().timestamp())}",
        extra_data={"order_id": order_id},
    )

    await db.commit()

    return {
        "success": True,
        "transactionId": str(entry.id),
        "balance_remaining": float(balance - amount),
    }
