"""
Invoice Generation Service
"""

from typing import Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from datetime import datetime

from app.orders.models import Order
from app.core.exceptions import ResourceNotFoundError


class InvoiceService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def generate_invoice_pdf(self, order_id: int) -> bytes:
        """
        Generates a professional PDF invoice for the given order.
        """
        from fpdf import FPDF
        import io

        result = await self.db.execute(
            select(Order)
            .where(Order.id == order_id)
            .options(selectinload(Order.items))
        )
        order = result.scalar_one_or_none()

        if not order:
            raise ResourceNotFoundError(f"Order {order_id} not found")

        # Basic Setup
        pdf = FPDF()
        pdf.add_page()
        pdf.set_font("Helvetica", "B", 16)

        # Header
        pdf.cell(0, 10, "BIGGIFT INVOICE", ln=True, align="C")
        pdf.set_font("Helvetica", "", 10)
        pdf.cell(0, 5, f"Invoice #: INV-{order.order_number}", ln=True, align="R")
        pdf.cell(0, 5, f"Date: {datetime.utcnow().strftime('%Y-%m-%d')}", ln=True, align="R")
        pdf.ln(10)

        # Billing Details
        pdf.set_font("Helvetica", "B", 12)
        pdf.cell(0, 10, "Bill To:", ln=True)
        pdf.set_font("Helvetica", "", 10)
        pdf.cell(0, 5, f"{order.shipping_address_line1}", ln=True)
        pdf.cell(0, 5, f"{order.shipping_city}, {order.shipping_state} - {order.shipping_pincode}", ln=True)
        pdf.cell(0, 5, f"Phone: {order.shipping_phone}", ln=True)
        pdf.ln(10)

        # Table Header
        pdf.set_fill_color(240, 240, 240)
        pdf.set_font("Helvetica", "B", 10)
        pdf.cell(90, 10, "Product Description", 1, 0, "C", fill=True)
        pdf.cell(30, 10, "SKU", 1, 0, "C", fill=True)
        pdf.cell(20, 10, "Qty", 1, 0, "C", fill=True)
        pdf.cell(25, 10, "Rate", 1, 0, "C", fill=True)
        pdf.cell(25, 10, "Total", 1, 1, "C", fill=True)

        # Table Items
        pdf.set_font("Helvetica", "", 9)
        for item in order.items:
            # Handle long names by shortening
            name = (item.product_name[:45] + '...') if len(item.product_name) > 45 else item.product_name
            pdf.cell(90, 10, name, 1)
            pdf.cell(30, 10, item.product_sku, 1, 0, "C")
            pdf.cell(20, 10, str(item.quantity), 1, 0, "C")
            pdf.cell(25, 10, f"{float(item.unit_price):,.2f}", 1, 0, "R")
            pdf.cell(25, 10, f"{float(item.total_price):,.2f}", 1, 1, "R")

        pdf.ln(5)

        # Summary
        currency_code = "Rs." if order.currency == "INR" else order.currency
        
        pdf.set_font("Helvetica", "B", 10)
        pdf.cell(140, 10, "Subtotal", 0, 0, "R")
        pdf.cell(50, 10, f"{currency_code} {float(order.subtotal_amount):,.2f}", 1, 1, "R")
        
        pdf.cell(140, 10, "Tax", 0, 0, "R")
        pdf.cell(50, 10, f"{currency_code} {float(order.tax_amount):,.2f}", 1, 1, "R")
        
        pdf.cell(140, 10, "Shipping", 0, 0, "R")
        pdf.cell(50, 10, f"{currency_code} {float(order.shipping_amount):,.2f}", 1, 1, "R")

        pdf.set_font("Helvetica", "B", 12)
        pdf.cell(140, 10, "TOTAL AMOUNT", 0, 0, "R")
        pdf.set_fill_color(255, 230, 230)
        pdf.cell(50, 10, f"{currency_code} {float(order.total_amount):,.2f}", 1, 1, "R", fill=True)

        # Footer
        pdf.ln(20)
        pdf.set_font("Helvetica", "I", 8)
        pdf.cell(0, 10, "This is a computer-generated document and does not require a signature.", 0, 0, "C")

        return bytes(pdf.output())
