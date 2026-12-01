"""
Product utility functions for SKU generation, slug creation, etc.
"""

import re
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.products.models import Product


def slugify(text: str) -> str:
    """
    Convert text to URL-friendly slug.

    Args:
        text: Input text to slugify

    Returns:
        Slugified string
    """
    # Convert to lowercase
    text = text.lower()

    # Replace spaces and special characters with hyphens
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[-\s]+", "-", text)

    # Remove leading/trailing hyphens
    text = text.strip("-")

    return text


async def generate_sku(db: AsyncSession, vendor_id: Optional[int] = None) -> str:
    """
    Generate unique SKU for product.

    Format: BG-P-001, BG-P-002, ...
    
    Note: vendor_id parameter kept for backward compatibility but is ignored.
    All products now use platform SKU format.

    Args:
        db: Database session
        vendor_id: Deprecated - kept for backward compatibility

    Returns:
        Generated SKU string
    """
    # All products now use platform SKU format
    prefix = "BG-P"

    # Get last product with this prefix pattern
    result = await db.execute(
        select(Product)
        .where(Product.sku.like(f"{prefix}-%"))
        .order_by(Product.id.desc())
        .limit(1)
    )
    last_product = result.scalar_one_or_none()

    if last_product:
        # Extract number from SKU (BG-P-001 -> 001)
        try:
            last_num = int(last_product.sku.split("-")[-1])
            next_num = last_num + 1
        except (ValueError, IndexError):
            next_num = 1
    else:
        next_num = 1

    return f"{prefix}-{next_num:03d}"


def generate_variant_sku(product_sku: str, attributes: dict) -> str:
    """
    Generate SKU for product variant.

    Format: {product_sku}-{size_code}-{color_code}
    Example: BG-P-001-M-BLK

    Args:
        product_sku: Parent product SKU
        attributes: Variant attributes (size, color, etc.)

    Returns:
        Variant SKU string
    """
    codes = []

    # Size code
    if "size" in attributes:
        size = attributes["size"].upper()
        # Map common sizes to codes
        size_map = {
            "XS": "XS",
            "S": "S",
            "M": "M",
            "L": "L",
            "XL": "XL",
            "XXL": "XXL",
            "2XL": "XXL",
            "3XL": "XXXL",
        }
        codes.append(size_map.get(size, size[:3]))

    # Color code
    if "color" in attributes:
        color = attributes["color"].upper()
        # Map common colors to 3-letter codes
        color_map = {
            "BLACK": "BLK",
            "WHITE": "WHT",
            "RED": "RED",
            "BLUE": "BLU",
            "GREEN": "GRN",
            "YELLOW": "YLW",
            "ORANGE": "ORG",
            "PURPLE": "PUR",
            "PINK": "PNK",
            "BROWN": "BRN",
            "GRAY": "GRY",
            "GREY": "GRY",
            "NAVY": "NVY",
        }
        codes.append(color_map.get(color, color[:3]))

    # Add other attributes
    for key, value in attributes.items():
        if key not in ["size", "color"]:
            codes.append(str(value)[:3].upper())

    if codes:
        return f"{product_sku}-{'-'.join(codes)}"
    else:
        return f"{product_sku}-VAR"


async def ensure_unique_slug(
    db: AsyncSession, slug: str, product_id: Optional[int] = None
) -> str:
    """
    Ensure slug is unique by appending number if needed.

    Args:
        db: Database session
        slug: Proposed slug
        product_id: Product ID to exclude from check (for updates)

    Returns:
        Unique slug
    """
    original_slug = slug
    counter = 1

    while True:
        # Check if slug exists
        query = select(Product).where(Product.slug == slug)

        if product_id is not None:
            query = query.where(Product.id != product_id)

        result = await db.execute(query)
        existing = result.scalar_one_or_none()

        if not existing:
            return slug

        # Slug exists, try with counter
        slug = f"{original_slug}-{counter}"
        counter += 1

        # Safety limit
        if counter > 100:
            # Use timestamp as fallback
            import time

            return f"{original_slug}-{int(time.time())}"
