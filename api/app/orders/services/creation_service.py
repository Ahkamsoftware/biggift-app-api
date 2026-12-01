from datetime import datetime
from decimal import Decimal
from typing import List, Optional, Dict
from sqlalchemy import select
from app.orders.services.base_service import BaseOrderService
from app.orders.models import Order, OrderItem
from app.orders.enums import OrderStatus, PaymentStatus, PaymentMethod, CustomizationApprovalStatus
from app.users.enums import UserType
from app.customizations.order_integration import OrderCustomizationIntegration
from app.customizations.enums import ContentType
from app.products.stock_service import StockService
from app.core.exceptions import BusinessRuleViolation
from app.products.models import Product, ProductVariant
from app.orders.pricing import PricingEngine

class OrderCreationService(BaseOrderService):
    def __init__(self, db):
        super().__init__(db)
        self.customization_integration = OrderCustomizationIntegration(db)
        self.stock_service = StockService(db)

    async def create_order(
        self,
        user_id: int,
        user_type: UserType,
        vendor_id: Optional[int],
        payment_method: PaymentMethod,
        items: List[Dict],
        shipping_address: Dict,
        customizations: Optional[List[Dict]] = None,
    ) -> Order:
        """
        Create new order with pricing snapshots and stock reservation.
        """
        # Validate ownership rules
        if user_type == UserType.VENDOR_EMPLOYEE and not vendor_id:
            raise BusinessRuleViolation("Vendor employee orders must have vendor_id")

        if user_type == UserType.NORMAL_USER and vendor_id:
            raise BusinessRuleViolation("Normal user orders cannot have vendor_id")

        # Validate payment method
        if user_type == UserType.VENDOR_EMPLOYEE and payment_method != PaymentMethod.WALLET:
            raise BusinessRuleViolation("Vendor employees must use WALLET payment method")

        order_number = await self._generate_order_number()
        has_customization = False

        order = Order(
            order_number=order_number,
            user_id=user_id,
            vendor_id=vendor_id,
            status=OrderStatus.DRAFT,
            payment_method=payment_method,
            payment_status=PaymentStatus.PENDING,
            shipping_address_line1=shipping_address["line1"],
            shipping_address_line2=shipping_address.get("line2"),
            shipping_city=shipping_address["city"],
            shipping_state=shipping_address["state"],
            shipping_pincode=shipping_address["pincode"],
            shipping_country=shipping_address.get("country", "India"),
            shipping_phone=shipping_address["phone"],
        )

        self.db.add(order)
        await self.db.flush()

        product_ids = {item["product_id"] for item in items}
        variant_ids = {item.get("variant_id") for item in items if item.get("variant_id")}

        # Bulk fetch products
        product_result = await self.db.execute(select(Product).where(Product.id.in_(product_ids)))
        products_map = {p.id: p for p in product_result.scalars().all()}

        # Bulk fetch variants
        variants_map = {}
        if variant_ids:
            variant_result = await self.db.execute(select(ProductVariant).where(ProductVariant.id.in_(variant_ids)))
            variants_map = {v.id: v for v in variant_result.scalars().all()}

        for item_data in items:
            product = products_map.get(item_data["product_id"])
            if not product:
                raise BusinessRuleViolation(f"Product {item_data['product_id']} not found")

            variant_id = item_data.get("variant_id")
            variant = variants_map.get(variant_id) if variant_id else None
            variant_attributes = None

            if variant_id:
                if not variant or variant.product_id != product.id:
                    raise BusinessRuleViolation(f"Variant {variant_id} not found or does not belong to product {product.id}")
                variant_attributes = {"color": variant.color, "size": variant.size, "material": variant.material, "sku": variant.sku}

            unit_price = PricingEngine.calculate_item_unit_price(product, variant)
            quantity = item_data["quantity"]
            item_total = unit_price * quantity

            # Reserve stock
            if variant_id:
                await self.stock_service.reserve_stock(variant_id=variant_id, quantity=quantity, order_id=order.id)

            is_customizable = item_data.get("is_customizable", False)
            order_item = OrderItem(
                order_id=order.id,
                product_id=product.id,
                product_name=product.name,
                product_sku=variant_attributes["sku"] if variant_attributes else product.sku,
                variant_id=variant_id,
                variant_attributes=variant_attributes,
                quantity=quantity,
                unit_price=unit_price,
                total_price=item_total,
                tax_rate=product.tax_rate,
                is_customizable=is_customizable,
                product_thumbnail_url=product.thumbnail_url,
            )
            self.db.add(order_item)
            await self.db.flush()

            # Handle customization
            customization_data = item_data.get("customization")
            if is_customizable and customization_data:
                has_customization = True
                content_type = ContentType(customization_data.get("content_type", "TEXT"))
                draft = await self.customization_integration.customization_service.create_customization_draft(
                    order_id=order.id,
                    order_item_id=order_item.id,
                    branding_area_id=customization_data.get("branding_area_id"),
                    content_type=content_type,
                    user_id=user_id,
                    user_role=str(user_type.value),
                    user_ip="127.0.0.1",
                )
                await self.customization_integration.customization_service.update_customization_draft(
                    customization_id=draft.id,
                    text_content=customization_data.get("text_content"),
                    text_font=customization_data.get("text_font"),
                    text_color=customization_data.get("text_color"),
                    logo_file_path=customization_data.get("logo_file_path"),
                    user_id=user_id,
                    user_role=str(user_type.value),
                    user_ip="127.0.0.1",
                )

        if has_customization:
            await self.customization_integration.submit_order_customizations(order_id=order.id, user_id=user_id, user_role=str(user_type.value), user_ip="127.0.0.1")
            order.has_customization = True
            order.customization_approval_status = CustomizationApprovalStatus.PENDING

        # Final totals
        items_result = await self.db.execute(select(OrderItem).where(OrderItem.order_id == order.id))
        PricingEngine.recalculate_order_totals(order, list(items_result.scalars().all()))

        if has_customization:
            customization_total = await self.customization_integration.calculate_order_customization_total(order.id)
            order.subtotal_amount += customization_total
            order.tax_amount += PricingEngine.calculate_tax(customization_total, Decimal("18.0"))
            order.total_amount = order.subtotal_amount + order.tax_amount

        from datetime import timedelta
        order.expected_delivery_date = datetime.utcnow() + timedelta(days=7)
        return order

    async def _generate_order_number(self) -> str:
        from sqlalchemy import text
        from datetime import datetime
        year = datetime.utcnow().year

        # Atomic, race-condition-free sequence fetch
        result = await self.db.execute(text("SELECT NEXTVAL('order_number_seq')"))
        seq_val = result.scalar()
        return f"ORD-{year}-{seq_val:05d}"
