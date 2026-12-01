"""
Employee Dashboard Analytics Service.
Provides summary data for individual employees (users).
"""

from typing import Dict, Any, List
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.orders.models import Order
from app.orders.enums import OrderStatus
from app.wallets import Wallet, LedgerEntry


from app.profiles.models import EmployeeProfile
from app.wallets.wallet_service import WalletService

class EmployeeAnalyticsService:
    def __init__(self, db: AsyncSession, user_id: int):
        self.db = db
        self.user_id = user_id

    async def get_summary(self) -> Dict[str, Any]:
        """Get wallet balance and order history summary for the employee."""
        # 1. Wallet Balance
        profile_res = await self.db.execute(
            select(EmployeeProfile.id).where(EmployeeProfile.user_id == self.user_id)
        )
        profile_id = profile_res.scalar()

        balance = 0
        if profile_id:
            wallet_res = await self.db.execute(
                select(Wallet.id).where(Wallet.employee_id == profile_id)
            )
            wallet_id = wallet_res.scalar()
            if wallet_id:
                # Use robust balance check with locking if needed, 
                # but for dashboard read-only is fine unless simultaneous spending is a concern here
                balance = await WalletService.calculate_balance(self.db, wallet_id)

        # 2. Total Redeemed (Orders completed or processing)
        redeemed_spent = (
            await self.db.execute(
                select(func.sum(Order.total_amount))
                .where(Order.user_id == self.user_id)
                .where(
                    Order.status.in_(
                        [
                            OrderStatus.COMPLETED,
                            OrderStatus.DELIVERED,
                            OrderStatus.PROCESSING,
                        ]
                    )
                )
            )
        ).scalar() or 0

        # 3. Order Counts
        order_count = (
            await self.db.execute(
                select(func.count(Order.id)).where(Order.user_id == self.user_id)
            )
        ).scalar() or 0

        return {
            "wallet_balance": float(balance),
            "total_redeemed_value": float(redeemed_spent),
            "total_orders": order_count,
        }
