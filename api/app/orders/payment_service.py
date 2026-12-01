"""
Razorpay Payment Service

Encapsulates all direct interactions with the Razorpay API.
Following the principle of "boringly correct" financial operations.
"""

import logging
import razorpay
import razorpay.errors
import asyncio
from typing import Dict, Any, Optional, Callable, Awaitable
from decimal import Decimal
from app.core.config import settings
from app.core.exceptions import BusinessRuleViolation

logger = logging.getLogger(__name__)


class RazorpayService:
    """
    Dedicated service for Razorpay operations.
    """

    def __init__(self):
        if not settings.KEY_ID or not settings.KEY_SECRET:
            # In production, this should be caught early.
            # For now, we allow it to be None in dev if not using Razorpay.
            logger.warning("Razorpay credentials (KEY_ID/KEY_SECRET) not fully configured. Service will operate in restricted mode.")
            self.client = None
        else:
            logger.info("Initializing Razorpay client...")
            self.client = razorpay.Client(
                auth=(settings.KEY_ID, settings.KEY_SECRET.get_secret_value())
            )

    def _ensure_client(self):
        """Ensures the Razorpay client is initialized, attempting lazy initialization if needed."""
        if not self.client:
            # Try lazy initialization (in case settings were updated or loaded later)
            if settings.KEY_ID and settings.KEY_SECRET:
                logger.info("Initializing Razorpay client (lazy init)...")
                self.client = razorpay.Client(
                    auth=(settings.KEY_ID, settings.KEY_SECRET.get_secret_value())
                )
        
        if not self.client:
            logger.error(f"Razorpay configuration missing. KEY_ID present: {bool(settings.KEY_ID)}, KEY_SECRET present: {bool(settings.KEY_SECRET)}")
            raise BusinessRuleViolation(
                "Razorpay keys not configured. Check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."
            )

    def _get_client(self) -> Any:
        """Returns the client, ensured and typed as Any for Pyright."""
        self._ensure_client()
        return self.client

    async def _call_gateway(self, func: Callable[..., Any], *args, **kwargs) -> Any:
        """
        Helper to call gateway with retries and circuit breaker logic.
        """
        max_retries = 3
        retry_delay = 1 # Initial delay in seconds
        
        for attempt in range(max_retries):
            try:
                # Synchronous call to Razorpay library (must be wrapped if truly async needed,
                # but razorpay-python is blocking)
                return func(*args, **kwargs)
            except (razorpay.errors.ServerError, ConnectionError) as e:
                if attempt == max_retries - 1:
                    logger.error(f"Gateway Fatal Error after {max_retries} attempts: {str(e)}")
                    raise BusinessRuleViolation(f"Gateway is currently unavailable. Please try again later.")
                
                wait_time = retry_delay * (2 ** attempt)
                logger.warning(f"Gateway transient error (attempt {attempt+1}/{max_retries}). Retrying in {wait_time}s...")
                await asyncio.sleep(wait_time)
            except razorpay.errors.BadRequestError as e:
                logger.error(f"Gateway Bad Request: {str(e)}")
                raise BusinessRuleViolation(f"Invalid payment request: {str(e)}")
            except Exception as e:
                logger.exception(f"Unexpected Gateway Error: {str(e)}")
                raise BusinessRuleViolation(f"Payment gateway error: {str(e)}")

    async def create_order(
        self, amount: Decimal, receipt: str, metadata: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Creates a Razorpay order.
        Amount must be provided in Decimal (base currency).
        """
        # Convert to paise (smallest unit)
        amount_paise = int(amount * 100)

        try:
            order_data = {
                "amount": amount_paise,
                "currency": "INR",
                "receipt": receipt,
                "notes": metadata,
            }
            return await self._call_gateway(self._get_client().order.create, order_data)
        except Exception as e:
            # Re-raise to caller
            raise

    async def get_order_status(self, razorpay_order_id: str) -> str:
        """
        Fetches the current status of an order from Razorpay.
        Returns: 'created', 'attempted', 'paid'
        """
        try:
            order = await self._call_gateway(self._get_client().order.fetch, razorpay_order_id)
            return order.get("status")
        except Exception as e:
            raise

    async def get_order_payments(self, razorpay_order_id: str) -> Dict[str, Any]:
        """
        Fetches all payments associated with a Razorpay Order.
        """
        try:
            # This returns a collection of payments
            return self._get_client().order.fetch_payments(razorpay_order_id)
        except Exception as e:
            raise BusinessRuleViolation(f"Gateway Payments Fetch Failed: {str(e)}")

    async def verify_signature(self, payload: str, signature: str) -> bool:
        """
        Verifies the webhook signature.
        """
        if not settings.WEBHOOK_SECRET:
            logger.error(
                "CRITICAL: RAZORPAY_WEBHOOK_SECRET is not configured. Webhook signature verification will always fail. "
                "Automatic payment processing is disabled."
            )
            return False

        try:
            self._get_client().utility.verify_webhook_signature(
                payload,
                signature,
                settings.WEBHOOK_SECRET.get_secret_value(),
            )
            return True
        except Exception:
            return False

    async def verify_payment_signature(
        self, razorpay_order_id: str, razorpay_payment_id: str, razorpay_signature: str
    ) -> bool:
        """
        Verifies the payment signature from the frontend.
        """
        try:
            params_dict = {
                "razorpay_order_id": razorpay_order_id,
                "razorpay_payment_id": razorpay_payment_id,
                "razorpay_signature": razorpay_signature,
            }
            self._get_client().utility.verify_payment_signature(params_dict)
            return True
        except Exception as e:
            logger.error(f"Payment signature verification failed: {str(e)}")
            return False

    async def process_refund(
        self, payment_id: str, amount: Decimal, notes: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """
        Processes a refund for a payment.
        """
        amount_paise = int(amount * 100)

        try:
            refund_data = {
                "amount": amount_paise,
                "notes": notes or {},
            }
            return self._get_client().refund.create(payment_id, refund_data)
        except Exception as e:
            raise BusinessRuleViolation(f"Gateway Refund Failed: {str(e)}")


# Singleton instance
payment_gateway_service = RazorpayService()
