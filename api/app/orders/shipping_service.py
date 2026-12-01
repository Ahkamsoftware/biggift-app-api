import logging
from decimal import Decimal
from typing import List, Optional, Any
from app.core.config import settings
from app.orders.models import OrderItem

logger = logging.getLogger(__name__)


class ShippingService:
    @staticmethod
    def calculate_shipping(order: Any, items: Optional[List[OrderItem]] = None) -> Decimal:
        """
        Calculate shipping cost based on weight, distance, and order total.
        Uses configurable rates from app settings.
        """
        base_cost = Decimal(str(settings.SHIPPING_BASE_COST))
        per_item_cost = Decimal(str(settings.SHIPPING_PER_ITEM_COST))
        free_threshold = Decimal(str(settings.SHIPPING_FREE_THRESHOLD))

        if order.subtotal_amount > free_threshold:
            return Decimal("0.00")

        # Use explicit items list when provided; fall back to relationship for legacy callers
        items_list = items if items is not None else order.items
        item_count = len(items_list)

        # Base Shipping cost
        total_shipping = base_cost

        # Weight-based surcharge or per-item flat surcharge
        # If any item has shipping_weight, we could use that, 
        # but for now we'll stick to per-item flat rate as requested while allowing weight logic expansion
        weight_surcharge = Decimal("0.00")
        for item in items_list:
            # Note: order_items doesn't store weight by default, would need to join Product
            # For now, we perform the flat per-item surcharge scaling
            weight_surcharge += per_item_cost

        total_shipping += weight_surcharge

        return total_shipping.quantize(Decimal("0.01"))
