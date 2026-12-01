from app.core.celery_app import celery_app
from app.core.db import get_session
from sqlalchemy import select, func, case
from app.wallets.models import Wallet
from app.wallets.ledger import LedgerEntry
from app.wallets.enums import TransactionType
from app.audit.service import audit_service
from app.audit.enums import AuditAction, AuditEntity
import asyncio
import logging
from decimal import Decimal

logger = logging.getLogger(__name__)

async def _sync_wallets_internal():
    """Logic to sync denormalized balance with ledger sum."""
    async for db in get_session():
        # 1. Fetch all wallets to verify
        result = await db.execute(select(Wallet))
        wallets = result.scalars().all()
        
        correction_count = 0
        for wallet in wallets:
            # 2. Calculate factual balance from ledger (SELECT FOR UPDATE not needed for read-only check)
            balance_query = select(
                func.coalesce(
                    func.sum(case((LedgerEntry.type == TransactionType.CREDIT, LedgerEntry.amount), else_=0)) -
                    func.sum(case((LedgerEntry.type == TransactionType.DEBIT, LedgerEntry.amount), else_=0)),
                    0
                )
            ).where(LedgerEntry.wallet_id == wallet.id)
            
            factual_balance = (await db.execute(balance_query)).scalar() or Decimal("0.00")
            factual_balance = Decimal(str(factual_balance))
            
            # 3. Mismatch check
            if wallet.balance != factual_balance:
                logger.warning(f"BALANCE MISMATCH: Wallet {wallet.id} (Ref: {wallet.vendor_id}) "
                               f"Stored: {wallet.balance}, Factual: {factual_balance}")
                
                old_balance = wallet.balance
                wallet.balance = factual_balance
                correction_count += 1
                
                # 4. Audit Log
                await audit_service.log_action(
                    db,
                    user_id=1,  # System user ID
                    action=AuditAction.UPDATE,
                    entity_type=AuditEntity.WALLET,
                    entity_id=str(wallet.id),
                    vendor_id=wallet.vendor_id,
                    changes={
                        "old_balance": float(old_balance),
                        "new_balance": float(factual_balance),
                        "adjustment_type": "automated_reconciliation"
                    }
                )
        
        if correction_count > 0:
            await db.commit()
            logger.info(f"Reconciliation completed: {correction_count} wallets corrected.")
        else:
            logger.info("Reconciliation completed: 0 mismatches found.")
        break

@celery_app.task(name="app.tasks.wallet_tasks.sync_wallet_balances_task")
def sync_wallet_balances_task():
    """Background task to ensure financial integrity."""
    loop = asyncio.get_event_loop()
    return loop.run_until_complete(_sync_wallets_internal())
