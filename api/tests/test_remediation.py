import pytest
from decimal import Decimal
from pydantic import ValidationError
from app.product_requests.schemas import ProductRequestCreate, ProductRequestResponse
from app.wallets.models import Wallet
from app.wallets.enums import TransactionType, TransactionReason, WalletType
from app.wallets.ledger_service import LedgerService, InsufficientFundsError


def test_product_request_image_validation():
    """Verify max 5 images constraint."""
    valid_data = {
        "product_name": "Test Product",
        "description": "This is a valid description of the test product.",
        "reference_images": ["http://ex.com/1.jpg", "http://ex.com/2.jpg"],
    }
    # Should work
    req = ProductRequestCreate(**valid_data)
    assert len(req.reference_images) == 2

    invalid_data = valid_data.copy()
    invalid_data["reference_images"] = ["http://ex.com/img.jpg"] * 6

    with pytest.raises(ValidationError) as excinfo:
        ProductRequestCreate(**invalid_data)
    assert "Maximum 5 reference images allowed" in str(excinfo.value)


@pytest.mark.asyncio
async def test_wallet_balance_atomic_update(db_session, test_vendor):
    """Verify Wallet.balance updates after ledger entry."""
    # Create a test wallet
    wallet = Wallet(
        wallet_type=WalletType.VENDOR, vendor_id=test_vendor.id, balance=Decimal("100.00")
    )
    db_session.add(wallet)
    await db_session.flush()

    # CREDIT 50
    await LedgerService.create_ledger_entry(
        db=db_session,
        wallet_id=wallet.id,
        type=TransactionType.CREDIT,
        amount=Decimal("50.00"),
        reason=TransactionReason.VENDOR_TOP_UP,
        reference="test_ref_1",
        created_by=1,
        idempotency_key=f"pytest-{wallet.id}-key_1",
    )

    await db_session.refresh(wallet)
    assert wallet.balance == Decimal("150.00")

    # DEBIT 30
    await LedgerService.create_ledger_entry(
        db=db_session,
        wallet_id=wallet.id,
        type=TransactionType.DEBIT,
        amount=Decimal("30.00"),
        reason=TransactionReason.ORDER_PAYMENT,
        reference="test_ref_2",
        created_by=1,
        idempotency_key=f"pytest-{wallet.id}-key_2",
    )

    await db_session.refresh(wallet)
    assert wallet.balance == Decimal("120.00")

    # DEBIT Too Much
    with pytest.raises(InsufficientFundsError):
        await LedgerService.create_ledger_entry(
            db=db_session,
            wallet_id=wallet.id,
            type=TransactionType.DEBIT,
            amount=Decimal("200.00"),
            reason=TransactionReason.ORDER_PAYMENT,
            reference="test_ref_3",
            created_by=1,
            idempotency_key=f"pytest-{wallet.id}-key_3",
        )
