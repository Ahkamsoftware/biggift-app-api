import asyncio
import os
import sys
from decimal import Decimal
from sqlalchemy import select, func

# Add app to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.db import AsyncSessionLocal, engine
from app.wallets.models import Wallet
from app.wallets.ledger import LedgerEntry
from app.wallets.enums import TransactionType


async def sync_wallet_balances():
    """
    Recalculates Wallet.balance for all wallets based on ledger entries.
    Run once during deployment of the denormalized balance feature.
    """
    print("Starting Wallet Balance Sync...")

    async with AsyncSessionLocal() as session:
        # Get all wallets
        stmt = select(Wallet)
        result = await session.execute(stmt)
        wallets = result.scalars().all()

        updated_count = 0
        for wallet in wallets:
            # Calculate sum of credits
            credit_stmt = select(func.sum(LedgerEntry.amount)).where(
                LedgerEntry.wallet_id == wallet.id,
                LedgerEntry.type == TransactionType.CREDIT,
            )
            credits_res = await session.execute(credit_stmt)
            total_credits = credits_res.scalar() or Decimal("0.00")

            # Calculate sum of debits
            debit_stmt = select(func.sum(LedgerEntry.amount)).where(
                LedgerEntry.wallet_id == wallet.id,
                LedgerEntry.type == TransactionType.DEBIT,
            )
            debits_res = await session.execute(debit_stmt)
            total_debits = debits_res.scalar() or Decimal("0.00")

            new_balance = total_credits - total_debits

            if wallet.balance != new_balance:
                print(
                    f"   Wallet ID {wallet.id}: Updating balance {wallet.balance} -> {new_balance}"
                )
                wallet.balance = new_balance
                updated_count += 1

        await session.commit()
        print(f"\nSync complete. Updated {updated_count} wallets.")


if __name__ == "__main__":
    asyncio.run(sync_wallet_balances())
