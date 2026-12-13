"""
Seed data for the storefront live mockup (local / demo data).

  - Gives every colour used by product variants an exact swatch hex
    (product_option_values.hex_code under the "Color" option; creates the
    option value if it is missing).
  - Adds one default branding area per seeded product on its primary photo,
    placed by hand for the demo catalogue photos, with a surface type so the
    renderer warps artwork like the real object (fabric, cylinder, flat).

Run (inside the app container):
    docker exec biggift_app python scripts/seed_mockup_preview.py
Products that already have branding areas are skipped unless --force is
passed (then their areas are replaced).
"""

import asyncio
import sys
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import delete, func, select

from app.core.db import AsyncSessionLocal
from app.users.models import User  # noqa: F401  (mapper resolution)
from app.profiles.models import AdminProfile  # noqa: F401
from app.vendors.models import Vendor  # noqa: F401
from app.products.models import Product, ProductBrandingArea, ProductImage, ProductVariant
from app.products.options_models import ProductOption, ProductOptionValue
from app.customizations.models import BrandingArea  # noqa: F401

COLOR_HEX = {
    "white": "#F7F7F5", "off-white": "#EFEBE3", "cream": "#EDE3CF", "beige": "#D8C7A8",
    "black": "#1B1B1D", "matte black": "#232325", "black theme": "#1B1B1D",
    "charcoal": "#3A3B3F", "graphite": "#45474B", "gunmetal": "#53565B", "slate": "#5D6670",
    "grey": "#8C8F94", "heather grey": "#A3A5A8", "washed grey": "#7E8083", "silver": "#C3C6CA",
    "navy": "#1F2A44", "navy blue": "#1F2A44", "navy theme": "#1F2A44", "royal blue": "#2A4FB0",
    "red": "#C62828", "maroon": "#6D1F2B", "burgundy": "#6E1E2E", "pink": "#E8A3B5",
    "green": "#2E7D4F", "olive": "#6B6B3A", "sage": "#9CAF88", "sage green": "#9CAF88", "mint": "#B8E2C8",
    "brown": "#6B4A32", "tan brown": "#A47551", "kraft": "#B48A5F",
    "gold": "#C9A646", "red & gold": "#B3261E", "yellow": "#F2C230",
}

# (x, y, w, h) as fractions of the primary photo; surface; curvature; print method
AREAS = {
    1: ("Chest", (0.36, 0.17, 0.28, 0.24), "fabric", None, "print"),
    2: ("Chest", (0.37, 0.30, 0.30, 0.28), "fabric", None, "print"),
    3: ("Front", (0.10, 0.09, 0.23, 0.20), "fabric", None, "print"),
    4: ("Back", (0.32, 0.40, 0.36, 0.28), "fabric", None, "print"),
    5: ("Chest", (0.32, 0.15, 0.36, 0.30), "fabric", None, "print"),
    6: ("Front Panel", (0.32, 0.30, 0.28, 0.18), "cylinder", 0.45, "embroidery"),
    7: ("Front Panel", (0.25, 0.26, 0.30, 0.20), "cylinder", 0.45, "embroidery"),
    8: ("Wrap", (0.07, 0.64, 0.25, 0.20), "cylinder", 0.75, "print"),
    9: ("Wrap", (0.31, 0.66, 0.34, 0.12), "cylinder", 0.7, "print"),
    10: ("Body", (0.44, 0.38, 0.17, 0.30), "cylinder", 0.85, "print"),
    11: ("Sleeve", (0.33, 0.36, 0.27, 0.26), "cylinder", 0.75, "print"),
    12: ("Front", (0.20, 0.30, 0.25, 0.25), "fabric", None, "print"),
    13: ("Front", (0.30, 0.30, 0.40, 0.24), "fabric", None, "emboss"),
    14: ("Front", (0.33, 0.38, 0.18, 0.20), "flat", None, "emboss"),
    15: ("Cover", (0.16, 0.25, 0.30, 0.30), "flat", None, "print"),
    16: ("Barrel", (0.474, 0.38, 0.045, 0.26), "cylinder", 0.9, "engrave"),
    17: ("Cover", (0.15, 0.55, 0.32, 0.20), "flat", None, "print"),
    18: ("Case", (0.08, 0.20, 0.28, 0.15), "flat", None, "print"),
    19: ("Ear Cup", (0.70, 0.58, 0.15, 0.15), "flat", None, "print"),
    20: ("Top", (0.45, 0.33, 0.20, 0.14), "flat", None, "print"),
    21: ("Top Band", (0.25, 0.10, 0.50, 0.08), "flat", None, "print"),
    22: ("Dial", (0.41, 0.39, 0.12, 0.12), "flat", None, "engrave"),
    23: ("Shade", (0.62, 0.28, 0.20, 0.14), "cylinder", 0.5, "print"),
    24: ("Pot", (0.31, 0.47, 0.38, 0.22), "cylinder", 0.6, "print"),
    25: ("Lid", (0.15, 0.30, 0.25, 0.20), "flat", None, "print"),
    26: ("Lid", (0.25, 0.55, 0.35, 0.25), "flat", None, "print"),
    27: ("Sticker", (0.30, 0.30, 0.40, 0.40), "flat", None, "print"),
    28: ("Sticker", (0.30, 0.30, 0.40, 0.40), "flat", None, "print"),
    29: ("Box", (0.43, 0.40, 0.30, 0.20), "flat", None, "print"),
    30: ("Page", (0.55, 0.55, 0.25, 0.25), "flat", None, "print"),
}


# Primary photo of these products shows this variant colour
PHOTO_COLORS = {1: "White", 2: "Black", 4: "Heather Grey", 8: "White", 10: "Sage Green"}


async def tag_photos(db) -> int:
    tagged = 0
    for product_id, color in PHOTO_COLORS.items():
        variant = (
            await db.execute(
                select(ProductVariant)
                .where(ProductVariant.product_id == product_id)
                .where(ProductVariant.attributes["color"].as_string() == color)
                .order_by(ProductVariant.id)
                .limit(1)
            )
        ).scalar_one_or_none()
        image = (
            await db.execute(
                select(ProductImage)
                .where(ProductImage.product_id == product_id)
                .order_by(ProductImage.display_order, ProductImage.id)
                .limit(1)
            )
        ).scalar_one_or_none()
        if variant and image and image.color_variant_id != variant.id:
            image.color_variant_id = variant.id
            tagged += 1
    return tagged


async def seed_colors(db) -> int:
    option = (
        await db.execute(select(ProductOption).where(func.lower(ProductOption.name) == "color"))
    ).scalar_one_or_none()
    if option is None:
        option = ProductOption(name="Color", display_order=0)
        db.add(option)
        await db.flush()
    existing = {
        v.value.strip().lower(): v
        for v in (
            await db.execute(select(ProductOptionValue).where(ProductOptionValue.option_id == option.id))
        ).scalars()
    }
    variant_colors = {
        c
        for (c,) in (
            await db.execute(
                select(ProductVariant.attributes["color"].as_string()).where(
                    ProductVariant.attributes["color"].as_string().isnot(None)
                )
            )
        ).all()
    }
    names = {k: k for k in existing} | {c.strip().lower(): c for c in variant_colors}
    updated = 0
    for key, label in names.items():
        hex_code = COLOR_HEX.get(key)
        if not hex_code:
            continue
        row = existing.get(key)
        if row is None:
            db.add(ProductOptionValue(option_id=option.id, value=label, display_order=len(existing) + updated, hex_code=hex_code))
        elif row.hex_code != hex_code:
            row.hex_code = hex_code
        else:
            continue
        updated += 1
    return updated


async def seed_areas(db, force: bool) -> int:
    added = 0
    for product_id, (name, (fx, fy, fw, fh), surface, curvature, method) in AREAS.items():
        product = await db.get(Product, product_id)
        if product is None:
            continue
        has = (
            await db.execute(
                select(func.count()).select_from(ProductBrandingArea).where(ProductBrandingArea.product_id == product_id)
            )
        ).scalar()
        if has and not force:
            continue
        if has:
            await db.execute(delete(ProductBrandingArea).where(ProductBrandingArea.product_id == product_id))
        image = (
            await db.execute(
                select(ProductImage)
                .where(ProductImage.product_id == product_id)
                .order_by(ProductImage.display_order, ProductImage.id)
                .limit(1)
            )
        ).scalar_one_or_none()
        if image is None:
            continue
        iw, ih = image.width or 1200, image.height or 1200
        x, y, w, h = round(fx * iw), round(fy * ih), round(fw * iw), round(fh * ih)
        db.add(
            ProductBrandingArea(
                product_id=product_id,
                name=name,
                reference_image_id=image.id,
                x_coordinate=x,
                y_coordinate=y,
                width=w,
                height=h,
                corners=[[x, y], [x + w, y], [x + w, y + h], [x, y + h]],
                surface=surface,
                curvature=curvature,
                print_method=method,
                customization_price=Decimal("49.00") if method in ("embroidery", "engrave", "emboss") else Decimal("0"),
            )
        )
        added += 1
    return added


async def main(force: bool) -> None:
    async with AsyncSessionLocal() as db:
        colors = await seed_colors(db)
        areas = await seed_areas(db, force)
        photos = await tag_photos(db)
        await db.commit()
    print(f"colour hex set: {colors}, branding areas added: {areas}, photos tagged: {photos}")


if __name__ == "__main__":
    asyncio.run(main(force="--force" in sys.argv))
