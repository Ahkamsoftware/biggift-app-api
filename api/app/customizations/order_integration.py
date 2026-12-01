"""
Order-Customization Integration Service

Handles integration between order lifecycle and customization system.
Manages customization freezing, order total calculation, and state transitions.

ASYNC Implementation for OrderService compatibility.
"""

from decimal import Decimal
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.customizations.models import Customization
from app.customizations.enums import CustomizationStatus
from app.customizations.customization_service import CustomizationService
from app.orders.models import Order


class OrderCustomizationIntegration:
    """
    Integration service between orders and customizations.

    Ensures order lifecycle properly handles customization workflows.
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.customization_service = CustomizationService(db)

    async def calculate_order_customization_total(self, order_id: int) -> Decimal:
        """
        Calculate total customization cost for order.

        SERVER-SIDE calculation only.

        Args:
            order_id: Order ID

        Returns:
            Total customization cost
        """
        result = await self.db.execute(
            select(Customization).where(Customization.order_id == order_id)
        )
        customizations = result.scalars().all()

        total = Decimal("0.00")
        for customization in customizations:
            total += customization.calculated_price

        return total

    async def update_order_total_with_customizations(self, order: Order) -> None:
        """
        Update order total to include customization costs.

        Should be called after customization submission.

        Args:
            order: Order object
        """
        customization_total = await self.calculate_order_customization_total(order.id)

        # Update order total
        # Note: This assumes order total is recalculated from components
        order.total_amount += customization_total

        await self.db.commit()

    async def freeze_order_customizations(self, order_id: int) -> List[Customization]:
        """
        Freeze all customizations for an order.

        Called when payment is captured.
        After freezing, NO changes are allowed.

        Args:
            order_id: Order ID

        Returns:
            List of frozen customizations
        """
        result = await self.db.execute(
            select(Customization).where(
                Customization.order_id == order_id,
                Customization.status == CustomizationStatus.APPROVED,
            )
        )
        customizations = result.scalars().all()

        frozen_customizations = []
        for customization in customizations:
            frozen = await self.customization_service.freeze_customization(
                customization.id, reason="Payment captured"
            )
            frozen_customizations.append(frozen)

        return frozen_customizations

    async def get_order_customization_snapshot(self, order_id: int) -> dict:
        """
        Get immutable snapshot of all order customizations.

        Used for production and dispute resolution.

        Args:
            order_id: Order ID

        Returns:
            Dictionary with all customization snapshots
        """
        result = await self.db.execute(
            select(Customization).where(Customization.order_id == order_id)
        )
        customizations = result.scalars().all()

        snapshots = []
        for customization in customizations:
            snapshot = await self.customization_service.get_customization_snapshot(
                customization.id
            )
            snapshots.append(snapshot)

        return {
            "order_id": order_id,
            "customizations": snapshots,
            "total_customization_cost": float(
                await self.calculate_order_customization_total(order_id)
            ),
        }

    async def check_order_customizations_approved(self, order_id: int) -> bool:
        """
        Check if all order customizations are approved.

        Order can only proceed to PROCESSING if all customizations approved.

        Args:
            order_id: Order ID

        Returns:
            True if all approved, False otherwise
        """
        result = await self.db.execute(
            select(Customization).where(Customization.order_id == order_id)
        )
        customizations = result.scalars().all()

        if not customizations:
            return True  # No customizations, can proceed

        for customization in customizations:
            if customization.status not in [
                CustomizationStatus.APPROVED,
                CustomizationStatus.FROZEN,
            ]:
                return False

        return True

    async def get_pending_customizations(self, order_id: int) -> List[Customization]:
        """
        Get pending customizations for order.

        Args:
            order_id: Order ID

        Returns:
            List of pending customizations
        """
        result = await self.db.execute(
            select(Customization).where(
                Customization.order_id == order_id,
                Customization.status == CustomizationStatus.PENDING_APPROVAL,
            )
        )
        return list(result.scalars().all())

    async def has_rejected_customizations(self, order_id: int) -> bool:
        """
        Check if order has any rejected customizations.

        Args:
            order_id: Order ID

        Returns:
            True if any rejected, False otherwise
        """
        result = await self.db.execute(
            select(Customization).where(
                Customization.order_id == order_id,
                Customization.status == CustomizationStatus.REJECTED,
            )
        )
        rejected = result.scalar_one_or_none()

        return rejected is not None

    async def validate_customization_ownership(
        self, customization_id: int, user_id: int, vendor_id: Optional[int] = None
    ) -> bool:
        """
        Validate that user owns the customization.

        Tenant isolation check.

        Args:
            customization_id: Customization ID
            user_id: User ID
            vendor_id: Vendor ID (for vendor employees)

        Returns:
            True if user owns customization, False otherwise
        """
        result = await self.db.execute(
            select(Customization).where(Customization.id == customization_id)
        )
        customization = result.scalar_one_or_none()

        if not customization:
            return False

        # Get order
        order_result = await self.db.execute(
            select(Order).where(Order.id == customization.order_id)
        )
        order = order_result.scalar_one_or_none()

        if not order:
            return False

        # Check ownership
        if vendor_id:
            # Vendor employee: must match vendor_id
            return order.vendor_id == vendor_id
        else:
            # Normal user: must match user_id and vendor_id must be NULL
            return order.user_id == user_id and order.vendor_id is None

    async def submit_order_customizations(
        self, order_id: int, user_id: int, user_role: str, user_ip: str
    ) -> List[Customization]:
        """
        Submit all DRAFT customizations for an order.

        Called when order is created or payment initiated.
        """
        # Get all draft customizations for this order
        result = await self.db.execute(
            select(Customization).where(
                Customization.order_id == order_id,
                Customization.status == CustomizationStatus.DRAFT,
            )
        )
        drafts = result.scalars().all()

        submitted_customizations = []
        for draft in drafts:
            # delegated to service
            cust, _ = await self.customization_service.submit_customization(
                customization_id=draft.id,
                user_id=user_id,
                user_role=user_role,
                user_ip=user_ip,
            )
            submitted_customizations.append(cust)

        return submitted_customizations
