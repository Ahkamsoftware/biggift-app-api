"""
Catalogue PDF Generation Service
===============================

Generates branded PDF catalogues for products, themes, or search results.
"""

import logging
from typing import List, Optional
from datetime import datetime
from decimal import Decimal
from fpdf import FPDF
import io

from app.products.models import Product
from app.core.config import settings
from app.core.storage import storage_service

logger = logging.getLogger(__name__)


class CataloguePDFService:
    """Service for generating dynamic product catalogues in PDF format."""

    @staticmethod
    async def generate_catalogue(
        products: List[Product],
        title: str = "BIGWISH PRODUCT CATALOGUE",
        subtitle: str = "Premium Corporate Gifting Solutions",
    ) -> bytes:
        """
        Generate a high-fidelity PDF catalogue from a list of products.
        """
        pdf = FPDF()
        pdf.set_auto_page_break(auto=True, margin=15)

        # --- 1. Cover Page ---
        pdf.add_page()
        pdf.set_fill_color(44, 62, 80)  # Dark Blue
        pdf.rect(0, 0, 210, 297, "F")
        
        pdf.set_font("Helvetica", "B", 40)
        pdf.set_text_color(255, 255, 255)
        pdf.set_y(100)
        pdf.cell(0, 20, "BigWish", ln=True, align="C")
        
        pdf.set_font("Helvetica", "", 18)
        pdf.cell(0, 20, title, ln=True, align="C")
        
        pdf.set_y(150)
        pdf.set_font("Helvetica", "I", 14)
        pdf.cell(0, 10, subtitle, ln=True, align="C")
        
        pdf.set_y(260)
        pdf.set_font("Helvetica", "", 10)
        pdf.cell(0, 10, f"Issued: {datetime.now().strftime('%B %Y')}", ln=True, align="C")

        # --- 2. Product Listings ---
        pdf.add_page()
        pdf.set_text_color(0, 0, 0)
        
        # Header for the product pages
        pdf.set_font("Helvetica", "B", 16)
        pdf.cell(0, 10, "Our Collection", ln=True)
        pdf.ln(5)

        for i, product in enumerate(products):
            # Page break and header if near bottom
            if pdf.get_y() > 230:
                pdf.add_page()
                pdf.set_font("Helvetica", "B", 16)
                pdf.cell(0, 10, "Our Collection (cont.)", ln=True)
                pdf.ln(5)

            # Start of a product block
            start_y = pdf.get_y()
            
            # Left Column: Image (if available)
            has_image = False
            if product.thumbnail_url:
                try:
                    # Download thumbnail or use storage service
                    # Note: FPDF2 supports BytesIO. We'll try to read it.
                    img_data = await storage_service.read_file(product.thumbnail_url)
                    img_buf = io.BytesIO(img_data)
                    # Position image at (15, y) with width 40
                    pdf.image(img_buf, x=15, y=start_y, w=40)
                    has_image = True
                except Exception as e:
                    logger.warning(f"Failed to include image for product {product.id}: {e}")

            # Right Column: Text
            pdf.set_left_margin(60 if has_image else 15)
            pdf.set_y(start_y)
            
            # Name
            pdf.set_font("Helvetica", "B", 12)
            pdf.cell(0, 7, product.name, ln=True)
            
            # SKU
            pdf.set_font("Helvetica", "I", 9)
            pdf.set_text_color(100, 100, 100)
            pdf.cell(0, 5, f"SKU: {product.sku}", ln=True)
            
            # Price
            pdf.set_font("Helvetica", "B", 10)
            pdf.set_text_color(52, 152, 219)  # Blue
            pdf.cell(0, 7, f"Price: {settings.CURRENCY_SYMBOL}{product.base_price}", ln=True)
            
            # Description
            pdf.set_font("Helvetica", "", 9)
            pdf.set_text_color(0, 0, 0)
            pdf.multi_cell(0, 5, product.description or "No description available.")
            
            # Customization Badge
            if product.is_customizable:
                pdf.ln(2)
                pdf.set_font("Helvetica", "B", 7)
                pdf.set_fill_color(231, 76, 60)  # Red
                pdf.set_text_color(255, 255, 255)
                pdf.cell(30, 5, " CUSTOMIZABLE ", fill=True, ln=True, align="C")
                pdf.set_text_color(0, 0, 0)

            # Reset margin and draw separator
            pdf.set_left_margin(15)
            pdf.ln(10)
            pdf.set_draw_color(220, 220, 220)
            pdf.line(15, pdf.get_y(), 195, pdf.get_y())
            pdf.ln(5)

        # --- 3. Footer ---
        # FPDF page footers are handled via subclassing, but we can do a simple one here
        # or just add to the last page. For a service, we'll just add it to all pages
        # by looping back or just accept it's on the last one for now to keep it simple.
        
        # Final Output
        pdf_content = pdf.output()
        if isinstance(pdf_content, str):
            pdf_content = pdf_content.encode("latin1")

        return bytes(pdf_content)
