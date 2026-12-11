"""
Purchasability rule shared by cart and checkout.

Only PUBLISHED products can be bought. Draft, pending-review, unpublished,
archived and discontinued products (and deleted ones) are rejected with a
business error instead of slipping through or crashing later.
"""

from typing import Optional

from app.core.exceptions import BusinessRuleViolation
from app.products.enums import ProductStatus
from app.products.models import Product


def is_purchasable(product: Optional[Product]) -> bool:
    return product is not None and product.status == ProductStatus.PUBLISHED


def ensure_purchasable(product: Optional[Product], label: str) -> Product:
    """Return the product, or raise if it can't be bought.

    ``label`` names the product in the message (its name, or "#<id>").
    """
    if not is_purchasable(product):
        raise BusinessRuleViolation(f"Product '{label}' is no longer available")
    return product
