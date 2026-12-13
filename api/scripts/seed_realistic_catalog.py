"""
Seed a realistic corporate-gifting catalogue (local / demo data).

Creates 7 categories, 18 subcategories and 30 PUBLISHED products with:
  - INR pricing (base + offer price), 18% tax rate, shipping weight
  - colour x size variants with per-variant stock (variant.stock + product_stock)
  - 1-3 product images (Unsplash photos, verified to load and to show the product,
    no third-party brand logos), specs, branding areas
  - 6 products curated into vendor 1's brand store (if that vendor exists)

Ratings / review counts are left at 0: no fabricated reviews.

Run (inside the app container):
    docker exec biggift_app python scripts/seed_realistic_catalog.py
Refuses to run if products already exist, unless --force is passed.
"""

import asyncio
import sys
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import func, select

from app.core.db import AsyncSessionLocal
from app.users.models import User  # noqa: F401  (mapper resolution)
from app.profiles.models import AdminProfile  # noqa: F401
from app.vendors.models import Vendor, VendorCuration
from app.products.models import (
    Category,
    Product,
    ProductImage,
    ProductSpecs,
    ProductStock,
    ProductVariant,
    Subcategory,
)
from app.customizations.models import BrandingArea
from app.customizations.enums import ContentType, PriceImpactType
from app.products.enums import ProductStatus, VisibilityType
from app.products.utils import ensure_unique_slug, generate_sku, generate_variant_sku, slugify

U = "https://images.unsplash.com/photo-{}"


def img(photo_id: str, w: int = 1200) -> str:
    return f"{U.format(photo_id)}?w={w}&h={w}&fit=crop&auto=format&q=80"


# photo ids (checked: load + show the right thing + no brand logos)
P = {
    "tee_white": "1521572163474-6864f9cf17ab",
    "tee_black": "1583743814966-8936f5b7be1a",
    "tee_stack": "1562157873-818bc0726f68",
    "tee_model": "1586790170083-2f9ceadc732d",
    "hoodie": "1556821840-3a63f95609a7",
    "sweatshirt": "1620799140408-edc6dcb6d633",
    "cap_white": "1588850561407-ed78c282e89b",
    "cap_grey": "1521369909029-2afed882baee",
    "mug_white": "1514228742587-6b1558fcca3d",
    "mug_latte": "1517256064527-09c73fc73e38",
    "bottle": "1602143407151-7111542de6e8",
    "coffee_cup": "1577937927133-66ef06acdf18",
    "backpack": "1553062407-98eeb64c6a62",
    "backpack_leather": "1622560480605-d83c853bc5c3",
    "wallet": "1627123424574-724758594e93",
    "pen_black": "1583485088034-697b5bc54ccd",
    "notebook_pen": "1531346878377-a5be20888e57",
    "book_coffee": "1544716278-ca5e3f4abd8c",
    "journal_fountain": "1517842645767-c639042777db",
    "mouse": "1527864550417-7fd91fc51a46",
    "earbuds": "1606220588913-b3aacb4d2f46",
    "headphones": "1505740420928-5e560c06d30e",
    "watch": "1523275335684-37898b6baf30",
    "lamp": "1507473885765-e6ed057f782c",
    "keyboard": "1587829741301-dc798b83add3",
    "giftbox_pink": "1549465220-1a8b9238cd48",
    "gifts_festive": "1513885535751-8b9238bd345a",
    "gift_bows": "1607344645866-009c320b63e0",
    "gift_parcel": "1512909006721-3d6018887383",
    "truffles": "1549007994-cb92caebd54b",
    "coffee_beans": "1447933601403-0c6688de566e",
    "succulent": "1485955900006-10f4d324d411",
}

CATEGORIES = {
    "Apparel": ("Branded clothing for teams, events and onboarding.", "tee_stack",
                ["T-Shirts", "Hoodies & Sweatshirts", "Caps"]),
    "Drinkware": ("Mugs, bottles and tumblers that live on every desk.", "bottle",
                  ["Mugs", "Bottles & Tumblers"]),
    "Bags & Leather": ("Backpacks and leather accessories for daily carry.", "backpack",
                       ["Backpacks", "Wallets"]),
    "Stationery": ("Notebooks, pens and writing gift sets.", "notebook_pen",
                   ["Notebooks", "Pens", "Writing Gift Sets"]),
    "Tech & Gadgets": ("Audio, desk tech and wearables.", "headphones",
                       ["Audio", "Computer Accessories", "Wearables"]),
    "Home & Desk": ("Lighting and decor for a better workspace.", "lamp",
                    ["Desk Lighting", "Desk Decor"]),
    "Gift Hampers": ("Curated hampers for festivals, clients and new joiners.", "gifts_festive",
                     ["Festive Hampers", "Gourmet", "Welcome Kits"]),
}

SIZES = ["S", "M", "L", "XL", "XXL"]
D = Decimal

PRODUCTS = [
    # ---- Apparel
    dict(name="Classic Crew-Neck Cotton T-Shirt", sub="T-Shirts", price=D("349"), offer=D("299"), weight=D("0.20"),
         images=["tee_white", "tee_model"], colors=["White", "Black", "Navy"], sizes=SIZES, stock=120,
         desc="Soft 180 GSM combed-cotton crew neck with a regular fit. Pre-shrunk fabric holds screen prints and embroidery well, making it the go-to tee for team days, offsites and event giveaways.",
         specs={"Material": "100% combed cotton", "GSM": "180", "Fit": "Regular", "Neck": "Crew neck", "Care": "Machine wash cold"},
         areas=["Front Chest", "Back", "Left Sleeve"], brand_store=True),
    dict(name="Heavyweight Black Tee", sub="T-Shirts", price=D("449"), offer=None, weight=D("0.25"),
         images=["tee_black"], colors=["Black", "Charcoal"], sizes=SIZES, stock=80,
         desc="A 220 GSM heavyweight tee with a slightly boxy cut and ribbed collar. Dark base makes light-ink and metallic prints pop.",
         specs={"Material": "100% cotton", "GSM": "220", "Fit": "Relaxed", "Neck": "Ribbed crew", "Care": "Wash inside out"},
         areas=["Front", "Back"]),
    dict(name="Team Pack — 10 Crew-Neck T-Shirts", sub="T-Shirts", price=D("2999"), offer=D("2699"), weight=D("2.00"),
         images=["tee_stack"], colors=["Assorted", "White", "Navy"], sizes=["S-XL mix", "M-XXL mix"], stock=40,
         desc="Ten crew-neck tees in one pack with a size mix of your choice. Ideal for small teams and hackathons; add your logo once and it is applied to every piece.",
         specs={"Pieces": "10", "Material": "100% cotton", "GSM": "180", "Size mix": "Configurable"},
         areas=["Front Chest", "Back"]),
    dict(name="Fleece Pullover Hoodie", sub="Hoodies & Sweatshirts", price=D("1199"), offer=D("999"), weight=D("0.55"),
         images=["hoodie"], colors=["Heather Grey", "Black", "Navy"], sizes=SIZES, stock=60,
         desc="Brushed-fleece pullover hoodie with a lined hood and kangaroo pocket. A warm, durable layer for winter onboarding kits and team jackets.",
         specs={"Material": "80% cotton / 20% polyester fleece", "GSM": "320", "Fit": "Regular", "Pocket": "Kangaroo"},
         areas=["Front Chest", "Back", "Hood"], brand_store=True),
    dict(name="Organic Cotton Crewneck Sweatshirt", sub="Hoodies & Sweatshirts", price=D("999"), offer=None, weight=D("0.45"),
         images=["sweatshirt"], colors=["Off-White", "Sage", "Black"], sizes=SIZES, stock=50,
         desc="Certified organic cotton sweatshirt with a clean crewneck and ribbed cuffs. A minimal canvas for tone-on-tone embroidery.",
         specs={"Material": "100% organic cotton", "GSM": "300", "Fit": "Relaxed", "Certification": "GOTS"},
         areas=["Front Chest", "Back"]),
    dict(name="Structured Trucker Cap", sub="Caps", price=D("299"), offer=None, weight=D("0.10"),
         images=["cap_white"], colors=["White", "Black"], sizes=["One Size"], stock=150,
         desc="Five-panel trucker cap with a structured front, breathable mesh back and snapback closure. The tall front panel takes large embroidered logos.",
         specs={"Panels": "5", "Back": "Mesh", "Closure": "Snapback", "Fit": "Adjustable"},
         areas=["Front Panel", "Side"]),
    dict(name="Washed Cotton Baseball Cap", sub="Caps", price=D("349"), offer=D("299"), weight=D("0.10"),
         images=["cap_grey"], colors=["Washed Grey", "Navy", "Olive"], sizes=["One Size"], stock=140,
         desc="Garment-washed six-panel cap with a curved brim and brass buckle strap for a lived-in look.",
         specs={"Material": "100% cotton twill", "Panels": "6", "Closure": "Metal buckle", "Brim": "Curved"},
         areas=["Front Panel", "Back Strap"]),
    # ---- Drinkware
    dict(name="Classic Ceramic Mug 330 ml", sub="Mugs", price=D("249"), offer=D("199"), weight=D("0.35"),
         images=["mug_white"], colors=["White", "Matte Black"], sizes=["330 ml"], stock=300,
         desc="Glossy ceramic mug with a comfortable C-handle. Sublimation-ready for full-colour wraparound prints; microwave and dishwasher safe.",
         specs={"Material": "Ceramic", "Capacity": "330 ml", "Print": "Sublimation / screen", "Dishwasher Safe": "Yes"},
         areas=["Front", "Back", "Wraparound"], brand_store=True),
    dict(name="Stoneware Café Latte Mug", sub="Mugs", price=D("299"), offer=None, weight=D("0.40"),
         images=["mug_latte"], colors=["Cream", "Slate"], sizes=["350 ml"], stock=180,
         desc="Wide-mouth stoneware mug sized for lattes and cappuccinos, with a speckled glaze finish.",
         specs={"Material": "Stoneware", "Capacity": "350 ml", "Finish": "Speckled glaze", "Microwave Safe": "Yes"},
         areas=["Front"]),
    dict(name="Insulated Steel Bottle 750 ml", sub="Bottles & Tumblers", price=D("899"), offer=D("749"), weight=D("0.38"),
         images=["bottle"], colors=["Sage Green", "Black", "White", "Navy"], sizes=["500 ml", "750 ml"], stock=110,
         desc="Double-wall vacuum-insulated 304 stainless-steel bottle with a powder-coat finish. Keeps drinks cold for 24 hours and hot for 12, with a leak-proof lid.",
         specs={"Material": "304 stainless steel", "Insulation": "Double-wall vacuum", "Cold": "24 h", "Hot": "12 h", "BPA Free": "Yes"},
         areas=["Body", "Lid"], brand_store=True),
    dict(name="Reusable Coffee Cup with Sleeve", sub="Bottles & Tumblers", price=D("449"), offer=None, weight=D("0.20"),
         images=["coffee_cup"], colors=["Kraft", "Black"], sizes=["350 ml"], stock=200,
         desc="Barista-standard reusable cup with a heat-protective sleeve and splash-proof lid — a practical swap for disposable cups.",
         specs={"Capacity": "350 ml", "Lid": "Splash-proof", "Sleeve": "Heat protective", "Dishwasher Safe": "Top rack"},
         areas=["Sleeve"]),
    # ---- Bags & Leather
    dict(name="Commuter Laptop Backpack 15.6\"", sub="Backpacks", price=D("1799"), offer=D("1499"), weight=D("0.85"),
         images=["backpack"], colors=["Navy", "Black", "Grey"], sizes=["15.6 inch"], stock=70,
         desc="Water-resistant commuter backpack with a padded 15.6\" laptop sleeve, quick-access front pocket and luggage pass-through strap.",
         specs={"Material": "600D polyester", "Laptop": "Up to 15.6\"", "Capacity": "22 L", "Water Resistant": "Yes", "Warranty": "1 year"},
         areas=["Front Panel", "Shoulder Strap"], brand_store=True),
    dict(name="Vintage Leather Backpack", sub="Backpacks", price=D("3499"), offer=None, weight=D("1.20"),
         images=["backpack_leather"], colors=["Tan Brown"], sizes=["Standard"], stock=0,
         desc="Full-grain buffalo leather backpack that develops a rich patina with use. Fits a 14\" laptop. Currently out of stock — back in about three weeks.",
         specs={"Material": "Full-grain leather", "Laptop": "Up to 14\"", "Lining": "Cotton canvas", "Branding": "Debossing"},
         areas=["Front Flap"]),
    dict(name="Full-Grain Leather Bifold Wallet", sub="Wallets", price=D("1299"), offer=D("1099"), weight=D("0.12"),
         images=["wallet"], colors=["Brown", "Black"], sizes=["Standard"], stock=90,
         desc="Slim bifold wallet in full-grain leather with six card slots and a note compartment, RFID-blocking lining and gift box.",
         specs={"Material": "Full-grain leather", "Card Slots": "6", "RFID Blocking": "Yes", "Packaging": "Gift box"},
         areas=["Inside Panel"]),
    # ---- Stationery
    dict(name="Executive Spiral Notebook & Pen Set", sub="Notebooks", price=D("549"), offer=None, weight=D("0.35"),
         images=["notebook_pen"], colors=["White", "Black"], sizes=["A5"], stock=160,
         desc="A5 spiral notebook with 160 ruled pages of 80 GSM paper, paired with a matching ballpoint pen.",
         specs={"Size": "A5", "Pages": "160 ruled", "Paper": "80 GSM", "Includes": "Ballpoint pen"},
         areas=["Front Cover"]),
    dict(name="Matte Black Metal Rollerball Pen", sub="Pens", price=D("399"), offer=D("349"), weight=D("0.05"),
         images=["pen_black"], colors=["Matte Black", "Gunmetal"], sizes=["Standard"], stock=400,
         desc="Balanced brass-body rollerball with a soft matte finish and smooth 0.5 mm German refill. Laser-engraves crisply.",
         specs={"Body": "Brass, matte coat", "Refill": "0.5 mm rollerball", "Refillable": "Yes", "Branding": "Laser engraving"},
         areas=["Barrel", "Clip"], brand_store=True),
    dict(name="Fountain Pen & Ruled Journal Gift Set", sub="Writing Gift Sets", price=D("1499"), offer=D("1299"), weight=D("0.50"),
         images=["journal_fountain"], colors=["Burgundy", "Black"], sizes=["A5"], stock=45,
         desc="A gift-boxed set with a medium-nib fountain pen, ink converter and a lay-flat A5 ruled journal on 100 GSM fountain-pen-friendly paper.",
         specs={"Nib": "Medium, stainless steel", "Journal": "A5, 192 pages", "Paper": "100 GSM", "Packaging": "Rigid gift box"},
         areas=["Journal Cover", "Gift Box Lid"]),
    # ---- Tech & Gadgets
    dict(name="True Wireless Earbuds", sub="Audio", price=D("1999"), offer=D("1599"), weight=D("0.15"),
         images=["earbuds"], colors=["Black", "White"], sizes=["Standard"], stock=85,
         desc="Bluetooth 5.3 earbuds with environmental noise cancellation for calls, 28 hours total playback with the case and USB-C fast charging.",
         specs={"Bluetooth": "5.3", "Playback": "7 h (28 h with case)", "Charging": "USB-C", "Water Resistance": "IPX4"},
         areas=["Case Lid"]),
    dict(name="Over-Ear Wireless Headphones", sub="Audio", price=D("2999"), offer=D("2499"), weight=D("0.30"),
         images=["headphones"], colors=["Black", "Beige"], sizes=["Standard"], stock=40,
         desc="Foldable over-ear headphones with 40 mm drivers, cushioned ear cups and 40 hours of battery life. A popular year-end and work-from-home gift.",
         specs={"Drivers": "40 mm", "Battery": "40 h", "Bluetooth": "5.2", "Foldable": "Yes"},
         areas=["Headband", "Ear Cup"]),
    dict(name="Wireless Optical Mouse", sub="Computer Accessories", price=D("699"), offer=None, weight=D("0.10"),
         images=["mouse"], colors=["Graphite", "Silver"], sizes=["Standard"], stock=130,
         desc="Ambidextrous 2.4 GHz wireless mouse with a nano receiver, 1600 DPI sensor and up to 12 months on one AA battery.",
         specs={"Connectivity": "2.4 GHz", "DPI": "1600", "Battery": "1 x AA (12 months)", "Compatibility": "Windows, macOS, Linux"},
         areas=["Top Shell"]),
    dict(name="Slim Wireless Keyboard", sub="Computer Accessories", price=D("1799"), offer=D("1599"), weight=D("0.40"),
         images=["keyboard"], colors=["White"], sizes=["Standard"], stock=35,
         desc="Low-profile scissor-switch keyboard that pairs with up to three devices over Bluetooth and recharges over USB-C.",
         specs={"Switches": "Scissor", "Connectivity": "Bluetooth, 3 devices", "Battery": "Rechargeable, USB-C", "Layout": "US English"},
         areas=["Top Bezel"]),
    dict(name="Minimal Analog Wrist Watch", sub="Wearables", price=D("2499"), offer=None, weight=D("0.15"),
         images=["watch"], colors=["White", "Black"], sizes=["40 mm"], stock=25,
         desc="Clean-dial quartz watch with a 40 mm case and silicone strap. Custom dial printing available from 50 units.",
         specs={"Movement": "Japanese quartz", "Case": "40 mm", "Strap": "Silicone", "Water Resistance": "3 ATM"},
         areas=["Dial", "Case Back"]),
    # ---- Home & Desk
    dict(name="Adjustable LED Desk Lamp", sub="Desk Lighting", price=D("1499"), offer=D("1299"), weight=D("1.10"),
         images=["lamp"], colors=["Charcoal", "White"], sizes=["Standard"], stock=30,
         desc="Steel-arm desk lamp with an adjustable head, warm 3000 K LED and a weighted base.",
         specs={"Light": "LED, 3000 K", "Arm": "Adjustable steel", "Power": "USB-C adapter", "Base": "Weighted"},
         areas=["Base"]),
    dict(name="Desk Succulent in Ceramic Pot", sub="Desk Decor", price=D("399"), offer=None, weight=D("0.50"),
         images=["succulent"], colors=["Mint", "White"], sizes=["Small"], stock=75,
         desc="Low-maintenance live succulent in a glazed ceramic pot — a small, sustainable desk gift. Ships in protective packaging within major cities.",
         specs={"Plant": "Live succulent", "Pot": "Glazed ceramic", "Care": "Water every 10-14 days", "Delivery": "Metro cities"},
         areas=["Pot Front"]),
    # ---- Gift Hampers
    dict(name="Celebration Gift Box", sub="Festive Hampers", price=D("1999"), offer=None, weight=D("1.20"),
         images=["giftbox_pink", "gift_bows"], colors=["Pink", "Gold"], sizes=["Standard"], stock=60,
         desc="A ribbon-wrapped celebration box with a curated mix of gourmet treats and a desk keepsake, plus a personalised message card.",
         specs={"Contents": "Gourmet treats, keepsake, message card", "Packaging": "Rigid box with ribbon", "Personalisation": "Message card"},
         areas=["Box Lid", "Message Card"]),
    dict(name="Festive Diwali Gift Hamper", sub="Festive Hampers", price=D("2999"), offer=D("2499"), weight=D("2.00"),
         images=["gifts_festive", "gift_bows"], colors=["Red & Gold"], sizes=["Standard", "Premium"], stock=100,
         desc="A festive hamper with dry fruits, artisan sweets, scented diyas and a brass keepsake. Volume pricing and pan-India delivery for client and employee gifting.",
         specs={"Contents": "Dry fruits, sweets, diyas, brass keepsake", "Packaging": "Festive gift box", "Delivery": "Pan-India", "Lead Time": "5-7 days"},
         areas=["Box Lid", "Sleeve"], brand_store=False),
    dict(name="Artisan Chocolate Truffle Box", sub="Gourmet", price=D("899"), offer=None, weight=D("0.40"),
         images=["truffles"], colors=["Assorted"], sizes=["12 pcs", "24 pcs"], stock=90,
         desc="Hand-rolled dark and milk chocolate truffles in a branded sleeve box. Shelf life is 45 days from dispatch.",
         specs={"Pieces": "12 / 24", "Type": "Dark & milk", "Shelf Life": "45 days", "Veg": "Yes"},
         areas=["Box Sleeve"]),
    dict(name="Single-Origin Coffee Hamper", sub="Gourmet", price=D("1499"), offer=D("1349"), weight=D("0.90"),
         images=["coffee_beans", "mug_latte"], colors=["Standard"], sizes=["Whole Bean", "Ground"], stock=55,
         desc="Two 250 g bags of single-origin coffee from Chikmagalur and Coorg estates with a stoneware mug and brew guide.",
         specs={"Coffee": "2 x 250 g", "Origin": "Chikmagalur, Coorg", "Includes": "Stoneware mug, brew guide", "Grind": "Whole bean / ground"},
         areas=["Bag Label", "Mug"]),
    dict(name="New Joiner Welcome Kit", sub="Welcome Kits", price=D("2499"), offer=D("2199"), weight=D("2.30"),
         images=["gift_parcel", "backpack", "notebook_pen"], colors=["Navy Theme", "Black Theme"], sizes=["Standard"], stock=65,
         desc="Everything a new hire needs on day one: laptop backpack, insulated bottle, notebook and pen set and a crew-neck tee, all branded and packed in a mailer box.",
         specs={"Includes": "Backpack, bottle, notebook & pen, t-shirt", "Branding": "All items", "Packaging": "Printed mailer box", "MOQ": "10 kits"},
         areas=["Mailer Box", "Backpack", "T-Shirt"]),
    dict(name="Book & Brew Reading Kit", sub="Welcome Kits", price=D("1199"), offer=None, weight=D("0.90"),
         images=["book_coffee", "coffee_cup"], colors=["Standard"], sizes=["Standard"], stock=40,
         desc="A cosy reading kit with a bestselling paperback of your choice, a reusable coffee cup and a ground-coffee sampler.",
         specs={"Includes": "Paperback, reusable cup, coffee sampler", "Book Choice": "From curated list", "Packaging": "Kraft gift box"},
         areas=["Gift Box", "Cup Sleeve"]),
]


async def main(force: bool) -> None:
    async with AsyncSessionLocal() as db:
        existing = (await db.execute(select(func.count(Product.id)))).scalar_one()
        if existing and not force:
            print(f"Refusing to seed: {existing} products already exist (pass --force to add anyway).")
            return

        vendor = (await db.execute(select(Vendor).where(Vendor.id == 1))).scalar_one_or_none()
        admin = (await db.execute(select(User).order_by(User.id).limit(1))).scalar_one_or_none()

        # categories / subcategories
        subs: dict[str, Subcategory] = {}
        for order, (cat_name, (desc, cover, sub_names)) in enumerate(CATEGORIES.items()):
            cat = Category(name=cat_name, slug=slugify(cat_name), description=desc,
                           display_order=order, is_active=True, image_url=img(P[cover], 600))
            db.add(cat)
            await db.flush()
            for s_order, sub_name in enumerate(sub_names):
                sub = Subcategory(category_id=cat.id, name=sub_name, slug=slugify(sub_name),
                                  description=f"{sub_name} for corporate gifting", display_order=s_order, is_active=True)
                db.add(sub)
                await db.flush()
                subs[sub_name] = sub

        curated = 0
        for n, d in enumerate(PRODUCTS, 1):
            sku = await generate_sku(db, None)
            slug = await ensure_unique_slug(db, slugify(d["name"]))
            effective = d["offer"] or d["price"]
            product = Product(
                subcategory_id=subs[d["sub"]].id, name=d["name"], sku=sku, slug=slug,
                description=d["desc"], base_price=d["price"], offer_price=d["offer"],
                tax_rate=D("18.00"), shipping_weight=d["weight"],
                status=ProductStatus.PUBLISHED, visibility=VisibilityType.PUBLIC,
                is_customizable=True, thumbnail_url=img(P[d["images"][0]], 600),
                meta_title=f"{d['name']} | Corporate Gifts | BIGGIFT", meta_description=d["desc"][:160],
                wizard_completeness={"step_1": True, "step_2": True, "step_3": True, "step_4": True},
                created_by_admin_id=admin.id if admin else None,
            )
            db.add(product)
            await db.flush()

            for order, key in enumerate(d["images"]):
                db.add(ProductImage(product_id=product.id, image_url=img(P[key]), thumbnail_url=img(P[key], 400),
                                    alt_text=d["name"], display_order=order, width=1200, height=1200))

            for color in d["colors"]:
                for size in d["sizes"]:
                    attrs = {"color": color, "size": size}
                    variant = ProductVariant(
                        product_id=product.id, sku=generate_variant_sku(sku, attrs),
                        name=f"{size} / {color}", combination_name=f"{color} / {size}",
                        price_offset=D("0.00"), price=effective, attributes=attrs,
                        stock=d["stock"], is_available=d["stock"] > 0,
                    )
                    db.add(variant)
                    await db.flush()
                    db.add(ProductStock(variant_id=variant.id, quantity=d["stock"], low_stock_threshold=10, is_managed=True))

            db.add(ProductSpecs(product_id=product.id, specifications=d["specs"]))
            for area in d["areas"]:
                db.add(BrandingArea(
                    product_id=product.id, area_identifier=slugify(area), area_display_name=area,
                    area_description=f"Branding area: {area}", allowed_content_type=ContentType.LOGO,
                    price_impact_type=PriceImpactType.FREE, price_impact_value=D("0.00"),
                    max_width_cm=D("10.00"), max_height_cm=D("10.00"), allowed_file_formats=["PNG", "SVG", "JPG"],
                    max_file_size_mb=5, min_resolution_dpi=300, is_active=True,
                ))

            if vendor and d.get("brand_store"):
                db.add(VendorCuration(vendor_id=vendor.id, product_id=product.id, created_by_id=admin.id if admin else 1))
                curated += 1
            await db.flush()
            print(f"  [{n:02d}/{len(PRODUCTS)}] {d['name']}  (₹{effective}, {len(d['colors']) * len(d['sizes'])} variants)")

        await db.commit()
        print(f"\nDone: {len(CATEGORIES)} categories, {len(subs)} subcategories, {len(PRODUCTS)} products, "
              f"{curated} curated to vendor {vendor.id if vendor else '-'}")


if __name__ == "__main__":
    asyncio.run(main(force="--force" in sys.argv))
