"""
Test script: renders all 25 email templates and writes them to a preview directory.
Run from api/: python3 scripts/test_email_templates.py
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.email.templates import EmailTemplateService

tpl = EmailTemplateService

TEMPLATES = [
    ("01_password_reset_otp", lambda: tpl.render_password_reset_otp("John Doe", "847291")),
    ("02_employee_invite", lambda: tpl.render_employee_invite("Jane Smith", "BigGift Corp", "https://biggift.in/setup?token=abc123")),
    ("03_welcome", lambda: tpl.render_welcome_email("John Doe")),
    ("04_generated_credentials", lambda: tpl.render_generated_credentials("Jane Smith", "BigGift Corp", "jane@biggift.in", "Temp@Pass123", "https://biggift.in/login")),
    ("05_order_confirmed", lambda: tpl.render_order_confirmed("John Doe", "BG-2026-001234")),
    ("06_order_shipped", lambda: tpl.render_order_shipped("John Doe", "BG-2026-001234", "DTDC12345678")),
    ("07_order_delivered", lambda: tpl.render_order_delivered("John Doe", "BG-2026-001234")),
    ("08_order_cancelled", lambda: tpl.render_order_cancelled("John Doe", "BG-2026-001234", "Payment not received within 48 hours")),
    ("09_refund_processed", lambda: tpl.render_refund_processed("John Doe", "BG-2026-001234", "₹2,500.00")),
    ("10_return_requested", lambda: tpl.render_return_requested("John Doe", "BG-2026-001234")),
    ("11_return_approved", lambda: tpl.render_return_approved("John Doe", "BG-2026-001234")),
    ("12_return_rejected", lambda: tpl.render_return_rejected("John Doe", "BG-2026-001234", "Item shows signs of use beyond inspection")),
    ("13_customization_submitted", lambda: tpl.render_customization_submitted("Admin User", "BG-2026-001234", "Corporate Gift Box", "https://biggift.in/admin/customization/42")),
    ("14_customization_approved", lambda: tpl.render_customization_approved("John Doe", "BG-2026-001234", "Corporate Gift Box")),
    ("15_customization_rejected", lambda: tpl.render_customization_rejected("John Doe", "BG-2026-001234", "Corporate Gift Box", "Logo resolution is too low (minimum 300 DPI required)")),
    ("16_dispute_raised", lambda: tpl.render_dispute_raised("John Doe", "BG-2026-001234", "DSP-2026-0042")),
    ("17_dispute_resolved", lambda: tpl.render_dispute_resolved("John Doe", "BG-2026-001234", "DSP-2026-0042", "Full refund approved")),
    ("18_dispute_rejected", lambda: tpl.render_dispute_rejected("John Doe", "BG-2026-001234", "DSP-2026-0042", "Insufficient evidence provided")),
    ("19_product_request_approved", lambda: tpl.render_product_request_approved("Vendor Admin", "Premium Leather Notebook", "Great product! Approved for catalog.")),
    ("20_product_request_rejected", lambda: tpl.render_product_request_rejected("Vendor Admin", "Generic Pen Set", "Similar products already exist in the catalog")),
    ("21_purchase_request_approved", lambda: tpl.render_purchase_request_approved("Vendor Admin", "10,000")),
    ("22_purchase_request_rejected", lambda: tpl.render_purchase_request_rejected("Vendor Admin", "5,000", "Payment reference could not be verified")),
    ("23_bulk_upload_summary", lambda: tpl.render_bulk_upload_summary("Admin User", "employees_dec2026.csv", 150, 142, 8)),
    ("24_vendor_approved", lambda: tpl.render_vendor_approved("BigGift Corp", "https://biggift.in/vendor/dashboard")),
    ("25_password_reset_link", lambda: tpl.render_password_reset("John Doe", "https://biggift.in/reset?token=xyz789", 24)),
]

OUTPUT_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "app", "public", "email-templates-preview",
)


def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"Writing {len(TEMPLATES)} templates to {OUTPUT_DIR}\n")

    for name, render_fn in TEMPLATES:
        html, text = render_fn()
        html_path = os.path.join(OUTPUT_DIR, f"{name}.html")
        with open(html_path, "w") as f:
            f.write(html)
        print(f"  ✓ {name}.html  ({len(html):,} bytes)")

    # Build an index page
    index_html = """<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>BigGift Email Templates Preview</title>
<style>
body{font-family:-apple-system,sans-serif;margin:0;background:#111827;color:#F9FAFB;}
.bar{background:#1F2937;padding:20px 32px;border-bottom:1px solid #374151;}
h1{margin:0;font-size:24px;color:#DA251C;}
p.sub{margin:4px 0 0;font-size:13px;color:#9CA3AF;}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px;padding:24px 32px;}
a.card{display:block;padding:16px 20px;background:#1F2937;border:1px solid #374151;border-radius:10px;text-decoration:none;color:#F9FAFB;transition:border-color .2s;}
a.card:hover{border-color:#DA251C;}
.num{font-size:12px;color:#DA251C;font-weight:700;margin-bottom:4px;}
.name{font-size:15px;font-weight:600;}
</style></head><body>
<div class="bar"><h1>BigGift Email Templates</h1><p class="sub">""" + f"{len(TEMPLATES)} branded templates with dark mode + responsive design" + """</p></div>
<div class="grid">"""

    for name, _ in TEMPLATES:
        num = name.split("_")[0]
        label = name[3:].replace("_", " ").title()
        index_html += f'\n<a class="card" href="{name}.html" target="_blank"><div class="num">#{num}</div><div class="name">{label}</div></a>'

    index_html += "\n</div></body></html>"

    with open(os.path.join(OUTPUT_DIR, "index.html"), "w") as f:
        f.write(index_html)

    print(f"\n  ✓ index.html (gallery)")
    print(f"\nDone! Open: http://localhost:8080/email-templates-preview/index.html")


if __name__ == "__main__":
    main()
