import logging
from typing import Dict, List, Optional, Any
from datetime import datetime
from sqlalchemy import select
from app.core.config import settings
from app.orders.services.base_service import BaseOrderService
from app.orders.models import Order, OrderPaymentRefund
from app.orders.enums import OrderStatus, PaymentStatus, RefundReason, PaymentMethod
from app.core.exceptions import BusinessRuleViolation
from app.orders.payment_service import payment_gateway_service

logger = logging.getLogger(__name__)

class OrderPaymentService(BaseOrderService):
    async def initiate_unified_payment(
        self, order_id: int | str, user_id: int, profile: Optional[Any] = None, use_points: bool = True
    ) -> Dict:
        """
        Single entry point for order payment initiation.
        Attempts Biggy Points if allowed, falls back to Razorpay.
        """
        from app.wallets.wallet_service import WalletService
        from app.wallets.ledger_service import LedgerService, InsufficientFundsError
        from app.wallets.enums import TransactionType, TransactionReason
        from app.profiles.models import EmployeeProfile

        if isinstance(order_id, str):
            result = await self.db.execute(select(Order).where(Order.order_number == order_id))
            order = result.scalar_one_or_none()
        else:
            order = await self.db.get(Order, order_id)

        if not order:
            raise BusinessRuleViolation("Order not found")

        # 1. Try Biggy Points (Priority)
        if use_points and isinstance(profile, EmployeeProfile):
            try:
                base_wallet = await WalletService.get_employee_wallet(self.db, profile.id)
                balance = await WalletService.get_available_balance(self.db, base_wallet.id)

                if balance >= order.total_amount:
                    # Deduct from wallet
                    transaction_id = f"TXN-OW-{order.order_number}"
                    await LedgerService.create_ledger_entry(
                        db=self.db,
                        wallet_id=base_wallet.id,
                        type=TransactionType.DEBIT,
                        amount=order.total_amount,
                        reason=TransactionReason.ORDER_PAYMENT,
                        reference=order.order_number,
                        created_by=user_id,
                        extra_data={"order_id": order.id},
                    )

                    # Update Order Status (Atomic)
                    order.payment_status = PaymentStatus.CAPTURED
                    order.payment_method = PaymentMethod.WALLET
                    if not order.extra_data:
                        order.extra_data = {}
                    order.extra_data["wallet_transaction_id"] = transaction_id

                    await self.state_machine.transition(
                        order_id=order.id,
                        to_status=OrderStatus.PROCESSING,
                        changed_by_user_id=user_id,
                        reason="Paid via Unified Facade (Biggy Points)",
                    )
                    
                    return {
                        "payment_method": "POINTS",
                        "success": True,
                        "transaction_id": transaction_id,
                        "amount": float(order.total_amount),
                        "status": "captured",
                        "message": "Payment successful via Biggy Points",
                    }
            except (InsufficientFundsError, Exception) as e:
                # Log error and fall through to Razorpay
                pass

        # 2. Razorpay Fallback
        try:
            razorpay_order = await payment_gateway_service.create_order(
                amount=order.total_amount,
                receipt=order.order_number,
                metadata={
                    "order_id": order.id,
                    "user_id": user_id,
                    "env": settings.ENV.value if hasattr(settings.ENV, "value") else settings.ENV
                }
            )
            
            # Store identifier in dedicated field
            order.razorpay_order_id = razorpay_order["id"]
            await self.db.commit()
            
            return {
                "payment_method": "RAZORPAY",
                "success": False,
                "razorpay_order_id": razorpay_order["id"],
                "razorpay_key": settings.KEY_ID,  # Added this
                "amount": float(order.total_amount),
                "status": "created",
                "message": "Proceed with Razorpay payment",
            }
        except Exception as e:
            await self.db.rollback()
            logger.error(f"Failed to create Razorpay order: {str(e)}")
            raise BusinessRuleViolation(f"Could not initiate payment gateway: {str(e)}")

    async def confirm_payment(
        self,
        order_id: int,
        user_id: int,
        razorpay_order_id: Optional[str] = None,
        razorpay_payment_id: Optional[str] = None,
        razorpay_signature: Optional[str] = None,
    ) -> Order:
        # Load with FOR UPDATE lock to prevent race conditions between Webhook and Frontend
        stmt = select(Order).where(Order.id == order_id).with_for_update()
        result = await self.db.execute(stmt)
        order = result.scalar_one_or_none()
        
        if not order:
            raise BusinessRuleViolation("Order not found")

        # 0. Idempotency & State Checks
        if order.status in (OrderStatus.PAYMENT_CONFIRMED, OrderStatus.PROCESSING, OrderStatus.CUSTOMIZATION_PENDING_APPROVAL):
            logger.info(f"Order {order.id} already in state {order.status.value}, skipping confirm_payment transition.")
            return order
            
        if order.status in (OrderStatus.CANCELLED, OrderStatus.REFUNDED, OrderStatus.DELIVERED):
            raise BusinessRuleViolation(f"Cannot confirm payment for order in {order.status.value} status.")

        # 1. Strict Idempotency Check: same payment_id tied to a *different* order
        if razorpay_payment_id:
            stmt = select(Order).where(Order.razorpay_payment_id == razorpay_payment_id)
            res = await self.db.execute(stmt)
            existing_payment = res.scalar_one_or_none()
            if existing_payment and existing_payment.id != order.id:
                raise BusinessRuleViolation(f"Payment {razorpay_payment_id} already associated with Order {existing_payment.order_number}")

        # A Razorpay order is only paid with gateway proof. Without this check,
        # posting {order_id} alone would mark an unpaid order as CAPTURED.
        # (Wallet orders confirm without Razorpay data.)
        if order.payment_method == PaymentMethod.RAZORPAY and not razorpay_payment_id:
            raise BusinessRuleViolation(
                "Razorpay payment details are required to confirm this order."
            )

        # Verify signature if Razorpay data is provided
        if razorpay_payment_id:
            if not razorpay_signature:
                raise BusinessRuleViolation("Razorpay signature is required for payment confirmation")

            actual_razorpay_order_id = razorpay_order_id or order.razorpay_order_id
            
            if not actual_razorpay_order_id:
                raise BusinessRuleViolation("No Razorpay order ID found for this order. Please initiate payment first.")

            is_valid = await payment_gateway_service.verify_payment_signature(
                razorpay_order_id=actual_razorpay_order_id,
                razorpay_payment_id=razorpay_payment_id,
                razorpay_signature=razorpay_signature,
            )
            if not is_valid:
                raise BusinessRuleViolation("Invalid payment signature. Verification failed.")

            # Update payment details
            order.razorpay_payment_id = razorpay_payment_id
            order.payment_method = PaymentMethod.RAZORPAY

        order.payment_status = PaymentStatus.CAPTURED
        await self.state_machine.transition(
            order_id=order.id,
            to_status=OrderStatus.PAYMENT_CONFIRMED,
            changed_by_user_id=user_id,
            reason="Payment confirmed via secure gateway",
        )
        return order

    async def confirm_payment_via_webhook(
        self,
        razorpay_order_id: str,
        razorpay_payment_id: str,
    ) -> Order:
        """
        Handle asynchronous payment confirmation from Razorpay Webhooks.
        """
        # 1. Lookup order
        stmt = select(Order).where(Order.razorpay_order_id == razorpay_order_id)
        result = await self.db.execute(stmt)
        order = result.scalar_one_or_none()

        if not order:
            raise BusinessRuleViolation(f"Order with Razorpay ID {razorpay_order_id} not found")

        # 2. Idempotency Check
        if order.status in [OrderStatus.PAYMENT_CONFIRMED, OrderStatus.PROCESSING]:
            return order

        # 3. Double check payment_id uniqueness
        stmt_p = select(Order).where(Order.razorpay_payment_id == razorpay_payment_id)
        res_p = await self.db.execute(stmt_p)
        existing_p = res_p.scalar_one_or_none()
        if existing_p and existing_p.id != order.id:
            raise BusinessRuleViolation(f"Payment ID {razorpay_payment_id} already used")

        # 4. Update and Transition
        order.razorpay_payment_id = razorpay_payment_id
        order.payment_status = PaymentStatus.CAPTURED
        order.payment_method = PaymentMethod.RAZORPAY

        await self.state_machine.transition(
            order_id=order.id,
            to_status=OrderStatus.PAYMENT_CONFIRMED,
            changed_by_user_id=order.user_id,
            reason=f"Payment confirmed via Webhook (Payment ID: {razorpay_payment_id})",
        )
        await self.db.commit()
        return order

    async def complete_wallet_payment(self, order_number: str, transaction_id: str, user_id: int) -> Order:
        """
        Complete order payment using wallet points.
        Transition from PENDING_PAYMENT -> PAYMENT_CONFIRMED.
        """
        result = await self.db.execute(select(Order).where(Order.order_number == order_number))
        order = result.scalar_one_or_none()
        
        if not order:
            raise BusinessRuleViolation(f"Order {order_number} not found")
            
        if order.status != OrderStatus.PENDING_PAYMENT:
            # If already paid (idempotency handled by wallet), just return
            if order.status in [OrderStatus.PAYMENT_CONFIRMED, OrderStatus.PROCESSING]:
                return order
            raise BusinessRuleViolation(f"Order {order_number} in invalid state for payment: {order.status}")

        # Update payment details
        order.payment_status = PaymentStatus.CAPTURED
        order.payment_method = PaymentMethod.WALLET
        # Link back to ledger transaction
        if not order.extra_data:
            order.extra_data = {}
        order.extra_data["wallet_transaction_id"] = transaction_id

        # Transition status
        await self.state_machine.transition(
            order_id=order.id,
            to_status=OrderStatus.PAYMENT_CONFIRMED,
            changed_by_user_id=user_id,
            reason=f"Paid via Wallet (Txn: {transaction_id})"
        )
        
        return order

    async def process_refund(self, order_id: int, refund_amount: float, refund_reason: RefundReason, processed_by_user_id: int) -> OrderPaymentRefund:
        from app.core.config import settings
        order = await self.db.get(Order, order_id)
        if not order: raise BusinessRuleViolation("Order not found")
        
        status = PaymentStatus.REFUNDED
        if refund_amount >= settings.REFUND_APPROVAL_THRESHOLD:
            status = PaymentStatus.APPROVAL_PENDING
            
        refund = OrderPaymentRefund(
            order_id=order_id, 
            refund_amount=refund_amount, 
            refund_reason=refund_reason, 
            processed_by_user_id=processed_by_user_id,
            refund_status=status
        )
        self.db.add(refund)
        return refund

    async def approve_large_refund(self, refund_id: int, approved_by_user_id: int) -> OrderPaymentRefund:
        refund = await self.db.get(OrderPaymentRefund, refund_id)
        if not refund: raise BusinessRuleViolation("Refund not found")
        refund.refund_status = PaymentStatus.REFUNDED
        return refund

    async def reject_large_refund(self, refund_id: int, rejected_by_user_id: int) -> OrderPaymentRefund:
        refund = await self.db.get(OrderPaymentRefund, refund_id)
        if not refund: raise BusinessRuleViolation("Refund not found")
        refund.refund_status = PaymentStatus.FAILED
        return refund
