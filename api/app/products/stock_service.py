"""
Stock Management Service - Production Ready

Thread-safe stock operations using pessimistic row-level locking.
Designed for high-concurrency scenarios (10,000+ concurrent users).

CRITICAL RULES:
- Never call db.commit() internally
- Always use SELECT FOR UPDATE when reading stock for writes
- Lock in ascending order (variant_id) to prevent deadlocks
- Handle lock timeouts gracefully
"""

from datetime import datetime, timedelta
from typing import Optional, List, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.exc import OperationalError
import logging

from app.products.models import (
    ProductVariant,
    ProductStock,
    StockReservation,
    StockReservationStatus,
    StockLog,
)
from app.products.enums import StockTransactionType
from app.core.exceptions import (
    InsufficientStockError,
    StockNotFoundError,
    StockLockTimeoutError,
    StockDeadlockError,
)

logger = logging.getLogger(__name__)

STOCK_RESERVATION_TIMEOUT_MINUTES = 30


class StockService:
    """
    Domain service for stock management.

    Guarantees:
    - Thread-safe operations (pessimistic locking)
    - No overselling (atomic check-and-decrement)
    - Complete audit trail
    - Transaction safety (no internal commits)
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def reserve_stock(
        self,
        variant_id: int,
        quantity: int,
        order_id: Optional[int] = None,
        user_id: Optional[int] = None,
        timeout_minutes: int = STOCK_RESERVATION_TIMEOUT_MINUTES,
    ) -> StockReservation:
        """
        Reserve stock with pessimistic row-level locking.

        Args:
            variant_id: Product variant to reserve
            quantity: Amount to reserve
            order_id: Associated order ID
            user_id: User making reservation
            timeout_minutes: Reservation expiration time

        Returns:
            Created StockReservation record

        Raises:
            InsufficientStockError: Not enough stock available
            StockNotFoundError: No stock record exists
            StockLockTimeoutError: Could not acquire lock
            StockDeadlockError: Deadlock detected

        Transaction:
            Does NOT commit - caller must commit transaction
        """
        if quantity <= 0:
            raise ValueError("Quantity must be positive")

        try:
            # 1. ACQUIRE ROW-LEVEL LOCK (blocks other transactions)
            stmt = (
                select(ProductStock)
                .where(ProductStock.variant_id == variant_id)
                .with_for_update(nowait=False)  # Wait for lock
            )
            result = await self.db.execute(stmt)
            stock = result.scalar_one_or_none()

            if not stock:
                # Verify variant exists
                variant_stmt = select(ProductVariant).where(
                    ProductVariant.id == variant_id
                )
                variant_result = await self.db.execute(variant_stmt)
                if not variant_result.scalar_one_or_none():
                    raise StockNotFoundError(f"Product variant {variant_id} not found")
                raise StockNotFoundError(f"No stock record for variant {variant_id}")

            # 2. VALIDATE AVAILABILITY (within critical section)
            if stock.is_managed:
                available = stock.quantity
                if available < quantity:
                    raise InsufficientStockError(
                        variant_id=variant_id,
                        requested=quantity,
                        available=available,
                    )

                # 3. ATOMIC DECREMENT
                stock.quantity -= quantity
                self.db.add(stock)

            # 4. CREATE RESERVATION RECORD
            reservation = StockReservation(
                variant_id=variant_id,
                order_id=order_id,
                quantity=quantity,
                status=StockReservationStatus.ACTIVE,
                expires_at=datetime.utcnow() + timedelta(minutes=timeout_minutes),
                reserved_by_user_id=user_id,
            )
            self.db.add(reservation)
            await self.db.flush()  # Get reservation.id without committing

            # 5. AUDIT LOG
            await self._log_transaction(
                variant_id=variant_id,
                transaction_type=StockTransactionType.RESERVATION_LOCK,
                change_amount=-quantity if stock.is_managed else 0,
                current_balance=stock.quantity if stock.is_managed else 0,
                reference_id=f"RES-{reservation.id}",
                reason=(
                    f"Stock reserved for order {order_id}"
                    if order_id
                    else "Stock reserved for checkout"
                ),
            )

            logger.info(
                f"Reserved stock: variant_id={variant_id}, quantity={quantity}, "
                f"reservation_id={reservation.id}, order_id={order_id}"
            )

            return reservation

        except OperationalError as e:
            error_msg = str(e).lower()
            if "timeout" in error_msg or "lock" in error_msg:
                logger.warning(f"Lock timeout acquiring stock: variant_id={variant_id}")
                raise StockLockTimeoutError(
                    f"Could not acquire lock on stock for variant {variant_id}. "
                    "High contention - please retry."
                )
            elif "deadlock" in error_msg:
                logger.error(f"Deadlock detected: variant_id={variant_id}")
                raise StockDeadlockError(
                    "Deadlock detected during stock reservation. Please retry."
                )
            raise

    async def reserve_multiple(
        self,
        items: List[Dict],  # [{"variant_id": int, "quantity": int}, ...]
        order_id: Optional[int] = None,
        user_id: Optional[int] = None,
    ) -> List[StockReservation]:
        """
        Reserve stock for multiple variants atomically.

        CRITICAL: Locks variants in ascending order to prevent deadlocks.

        Args:
            items: List of dicts with variant_id and quantity
            order_id: Associated order
            user_id: User making reservation

        Returns:
            List of created reservations

        Raises:
            InsufficientStockError: If any item has insufficient stock
            (All reservations will be rolled back by caller)
        """
        # DEADLOCK PREVENTION: Always lock in ascending order
        sorted_items = sorted(items, key=lambda x: x["variant_id"])

        reservations = []
        for item in sorted_items:
            reservation = await self.reserve_stock(
                variant_id=item["variant_id"],
                quantity=item["quantity"],
                order_id=order_id,
                user_id=user_id,
            )
            reservations.append(reservation)

        logger.info(f"Reserved {len(reservations)} variants for order {order_id}")
        return reservations

    async def release_reservation(
        self,
        reservation_id: int,
        reason: Optional[str] = None,
    ) -> bool:
        """
        Release a stock reservation and return stock.

        Called when:
        - Order cancelled before payment
        - Payment failed
        - Reservation expired (cleanup job)

        Transaction:
            Does NOT commit - caller must commit
        """
        try:
            # 1. LOCK RESERVATION
            stmt = (
                select(StockReservation)
                .where(StockReservation.id == reservation_id)
                .with_for_update()
            )
            result = await self.db.execute(stmt)
            reservation = result.scalar_one_or_none()

            if not reservation:
                logger.warning(f"Reservation {reservation_id} not found")
                return False

            if reservation.status != StockReservationStatus.ACTIVE:
                logger.info(
                    f"Reservation {reservation_id} already {reservation.status}"
                )
                return False

            # 2. LOCK STOCK
            stmt_stock = (
                select(ProductStock)
                .where(ProductStock.variant_id == reservation.variant_id)
                .with_for_update()
            )
            result_stock = await self.db.execute(stmt_stock)
            stock = result_stock.scalar_one_or_none()

            # 3. RETURN STOCK
            if stock and stock.is_managed:
                stock.quantity += reservation.quantity
                self.db.add(stock)

            # 4. MARK RESERVATION RELEASED
            reservation.status = StockReservationStatus.RELEASED
            reservation.released_at = datetime.utcnow()
            self.db.add(reservation)

            # 5. AUDIT LOG
            await self._log_transaction(
                variant_id=reservation.variant_id,
                transaction_type=StockTransactionType.RESERVATION_RELEASE,
                change_amount=reservation.quantity if stock and stock.is_managed else 0,
                current_balance=stock.quantity if stock and stock.is_managed else 0,
                reference_id=f"RES-{reservation.id}",
                reason=reason or "Reservation released",
            )

            logger.info(
                f"Released reservation: id={reservation_id}, "
                f"variant_id={reservation.variant_id}, reason={reason}"
            )

            return True

        except Exception as e:
            logger.error(f"Error releasing reservation {reservation_id}: {e}")
            raise

    async def release_stock(self, reservation_id: int) -> bool:
        """Alias for release_reservation (backward compatibility)."""
        return await self.release_reservation(reservation_id)

    async def confirm_reservation(self, reservation_id: int) -> bool:
        """
        Confirm reservation after payment success.
        Stock remains decremented (already done during reservation).

        Transaction:
            Does NOT commit - caller must commit
        """
        stmt = (
            select(StockReservation)
            .where(StockReservation.id == reservation_id)
            .with_for_update()
        )
        result = await self.db.execute(stmt)
        reservation = result.scalar_one_or_none()

        if not reservation:
            logger.warning(f"Reservation {reservation_id} not found for confirmation")
            return False

        if reservation.status != StockReservationStatus.ACTIVE:
            logger.warning(
                f"Reservation {reservation_id} is {reservation.status}, cannot confirm"
            )
            return False

        # Mark confirmed
        reservation.status = StockReservationStatus.CONFIRMED
        reservation.confirmed_at = datetime.utcnow()
        self.db.add(reservation)

        # Audit log
        await self._log_transaction(
            variant_id=reservation.variant_id,
            transaction_type=StockTransactionType.SALE,
            change_amount=0,  # Already decremented during reservation
            current_balance=0,  # Balance doesn't change
            reference_id=(
                f"ORD-{reservation.order_id}"
                if reservation.order_id
                else f"RES-{reservation.id}"
            ),
            reason="Reservation confirmed - payment successful",
        )

        logger.info(f"Confirmed reservation: id={reservation_id}")
        return True

    async def check_availability(
        self,
        variant_id: int,
        quantity: int,
    ) -> bool:
        """
        Check if stock is available WITHOUT locking.

        Use for:
        - Cart soft validation (display only)
        - Frontend stock indicators
        - Pre-checkout checks

        DO NOT use for:
        - Actual checkout (use reserve_stock instead)
        """
        stmt = select(ProductStock).where(ProductStock.variant_id == variant_id)
        result = await self.db.execute(stmt)
        stock = result.scalar_one_or_none()

        if not stock:
            return False

        if not stock.is_managed:
            return True  # Unlimited stock

        return stock.quantity >= quantity

    async def get_available_quantity(self, variant_id: int) -> int:
        """
        Get current available stock quantity.

        Note: This is a snapshot - can change immediately.
        Use reserve_stock for actual allocation.
        """
        stmt = select(ProductStock).where(ProductStock.variant_id == variant_id)
        result = await self.db.execute(stmt)
        stock = result.scalar_one_or_none()

        if not stock:
            return 0

        if not stock.is_managed:
            return 999999  # Unlimited

        return max(0, stock.quantity)

    async def update_stock_manual(
        self,
        variant_id: int,
        change_amount: int,
        transaction_type: StockTransactionType,
        reason: Optional[str] = None,
        performed_by_id: Optional[int] = None,
        reference_id: Optional[str] = None,
    ) -> ProductStock:
        """
        Manually adjust stock (admin operations).

        Used for:
        - Restocking
        - Manual adjustments
        - Returns
        - Damaged goods

        Transaction:
            Does NOT commit - caller must commit
        """
        stmt = (
            select(ProductStock)
            .where(ProductStock.variant_id == variant_id)
            .with_for_update()
        )
        result = await self.db.execute(stmt)
        stock = result.scalar_one_or_none()

        if not stock:
            raise StockNotFoundError(f"No stock record for variant {variant_id}")

        if stock.is_managed:
            new_quantity = stock.quantity + change_amount
            if new_quantity < 0:
                raise ValueError(
                    f"Operation would result in negative stock: {new_quantity}"
                )

            stock.quantity = new_quantity
            self.db.add(stock)

        await self._log_transaction(
            variant_id=variant_id,
            transaction_type=transaction_type,
            change_amount=change_amount,
            current_balance=stock.quantity if stock.is_managed else 0,
            reference_id=reference_id,
            reason=reason,
            performed_by_id=performed_by_id,
        )

        logger.info(
            f"Manual stock update: variant_id={variant_id}, "
            f"change={change_amount}, new_balance={stock.quantity}"
        )

        return stock

    async def update_stock_with_lock(
        self,
        variant_id: int,
        quantity_change: int,
        reason: Optional[str] = None,
        performed_by_id: Optional[int] = None,
    ) -> ProductStock:
        """Alias for update_stock_manual (backward compatibility)."""
        return await self.update_stock_manual(
            variant_id=variant_id,
            change_amount=quantity_change,
            transaction_type=StockTransactionType.ADJUSTMENT,
            reason=reason,
            performed_by_id=performed_by_id,
        )

    async def get_user_reservations(
        self,
        user_id: int,
        active_only: bool = True,
    ) -> List[StockReservation]:
        """Fetch reservations for a specific user."""
        stmt = select(StockReservation).where(
            StockReservation.reserved_by_user_id == user_id
        )
        if active_only:
            stmt = stmt.where(StockReservation.status == StockReservationStatus.ACTIVE)

        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_stock_history(
        self,
        variant_id: int,
        limit: int = 50,
        offset: int = 0,
    ) -> List[StockLog]:
        """Fetch stock ledger history for audit."""
        stmt = (
            select(StockLog)
            .where(StockLog.variant_id == variant_id)
            .order_by(StockLog.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def _get_reserved_quantity(self, variant_id: int) -> int:
        """
        Calculate total reserved quantity for a variant across all active reservations.
        """
        stmt = select(func.sum(StockReservation.quantity)).where(
            StockReservation.variant_id == variant_id,
            StockReservation.status == StockReservationStatus.ACTIVE,
        )
        result = await self.db.execute(stmt)
        return result.scalar() or 0

    async def _log_transaction(
        self,
        variant_id: int,
        transaction_type: StockTransactionType,
        change_amount: int,
        current_balance: int,
        reference_id: Optional[str] = None,
        reason: Optional[str] = None,
        performed_by_id: Optional[int] = None,
    ) -> None:
        """Create audit log entry."""
        log = StockLog(
            variant_id=variant_id,
            transaction_type=transaction_type,
            change_amount=change_amount,
            balance_after=current_balance,
            reference_id=reference_id,
            reason=reason,
            performed_by_id=performed_by_id,
            created_at=datetime.utcnow(),
        )
        self.db.add(log)
        await self.db.flush()


# Factory function for dependency injection
def get_stock_service(db: AsyncSession) -> StockService:
    """Create StockService instance."""
    return StockService(db)
