"""
BigGift Email Templates

All branded HTML email templates with dark mode + responsive design.
Each method returns (html_body, plain_text_body).
"""

from typing import Tuple
from html import escape

from app.core.email.base_template import (
    wrap_email,
    heading,
    greeting,
    paragraph,
    otp_block,
    warning_box,
    success_box,
    error_box,
    info_box,
    detail_table,
    cta_button,
    muted_text,
    BRAND_RED,
)
from app.core.email.config import email_config


class EmailTemplateService:
    """Renders all BigGift email templates with branded HTML + plain text."""

    # ── 1. Password Reset OTP ────────────────────────────────────────

    @staticmethod
    def render_password_reset_otp(
        user_name: str,
        otp_code: str,
        expiry_minutes: int = 10,
    ) -> Tuple[str, str]:
        body = (
            heading("Password Reset")
            + greeting(user_name, "we received a request to reset your password. Use the code below to continue.")
            + otp_block(otp_code)
            + warning_box(f"<strong>Expires in {expiry_minutes} minutes.</strong> Do not share this code with anyone. BIGGIFT will never ask for it.")
            + muted_text("If you didn't request a password reset, you can safely ignore this email. Your account is secure.")
        )
        html = wrap_email(
            "BigGift - Password Reset OTP",
            body,
            preheader=f"Your password reset code is {otp_code}. Valid for {expiry_minutes} minutes.",
        )
        text = f"""Password Reset

Hi {user_name},

We received a request to reset your password. Your verification code is:

{otp_code}

This code expires in {expiry_minutes} minutes. Do not share it with anyone.

If you didn't request this, ignore this email.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 2. Employee Invite ───────────────────────────────────────────

    @staticmethod
    def render_employee_invite(
        employee_name: str,
        vendor_name: str,
        setup_link: str,
        expiry_hours: int = 72,
    ) -> Tuple[str, str]:
        body = (
            heading("You're Invited!")
            + greeting(employee_name, f"you've been invited to join <strong>{escape(vendor_name)}</strong> on the BIGGIFT platform. We're excited to have you on board!")
            + paragraph("To get started, set up your account password by clicking below:")
            + cta_button("Set Your Password", setup_link)
            + paragraph(f'Or copy this link: <a href="{escape(setup_link)}" style="color:{BRAND_RED};word-break:break-all;font-size:13px;">{escape(setup_link)}</a>')
            + warning_box(f"<strong>Important:</strong> This invitation link expires in <strong>{expiry_hours} hours</strong>.")
            + muted_text("This link is unique to you and should not be shared. If you didn't expect this invitation, please contact your administrator.")
        )
        html = wrap_email(
            f"Welcome to {vendor_name}",
            body,
            preheader=f"You've been invited to join {vendor_name} on BIGGIFT",
        )
        text = f"""You're Invited to {vendor_name}!

Hi {employee_name},

You've been invited to join {vendor_name} on the BIGGIFT platform.

Set up your password: {setup_link}

This link expires in {expiry_hours} hours.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 3. Welcome Email ─────────────────────────────────────────────

    @staticmethod
    def render_welcome_email(
        user_name: str,
        platform_name: str = "BIGGIFT",
    ) -> Tuple[str, str]:
        body = (
            heading("Welcome to BIGGIFT!")
            + greeting(user_name, "your account has been successfully activated! You're all set to start using the platform.")
            + success_box("Your account is active and ready to use. Explore the dashboard to get started.")
            + paragraph("If you have any questions, our support team is always here to help.")
        )
        html = wrap_email(
            "Welcome to BIGGIFT",
            body,
            preheader=f"Welcome {user_name}! Your BIGGIFT account is active.",
        )
        text = f"""Welcome to BIGGIFT!

Hi {user_name},

Your account has been successfully activated. You're all set!

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 4. Generated Credentials ─────────────────────────────────────

    @staticmethod
    def render_generated_credentials(
        employee_name: str,
        vendor_name: str,
        login_email: str,
        password: str,
        login_link: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Your Account Credentials")
            + greeting(employee_name, f"your account for <strong>{escape(vendor_name)}</strong> has been created. Here are your temporary login credentials:")
            + detail_table([
                ("Email", escape(login_email)),
                ("Password", f'<code style="font-family:\'Courier New\',monospace;font-size:14px;background:#FEF3F2;padding:2px 6px;border-radius:4px;color:{BRAND_RED};">{escape(password)}</code>'),
            ])
            + warning_box("<strong>Security:</strong> Please log in and change your password immediately for your account's safety.")
            + cta_button("Login to Your Account", login_link)
        )
        html = wrap_email(
            f"Welcome to {vendor_name} - Your Credentials",
            body,
            preheader=f"Your {vendor_name} account credentials are ready",
        )
        text = f"""Your Account Credentials

Hi {employee_name},

Your account for {vendor_name} has been created.

Email: {login_email}
Password: {password}

Please log in and change your password immediately:
{login_link}

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 5. Order Confirmed ───────────────────────────────────────────

    @staticmethod
    def render_order_confirmed(
        user_name: str,
        order_number: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Order Confirmed")
            + greeting(user_name, f"your order <strong>{escape(order_number)}</strong> has been confirmed and is now being processed.")
            + detail_table([("Order Number", escape(order_number)), ("Status", "Confirmed & Processing")])
            + success_box("We'll update you as soon as your order is ready for shipment.")
            + muted_text("You can track your order status anytime from your order history.")
        )
        html = wrap_email(
            "Order Confirmed",
            body,
            preheader=f"Your order {order_number} has been confirmed",
        )
        text = f"""Order Confirmed

Hi {user_name},

Your order {order_number} has been confirmed and is being processed.

We'll update you when it's ready for shipment.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 6. Order Shipped ─────────────────────────────────────────────

    @staticmethod
    def render_order_shipped(
        user_name: str,
        order_number: str,
        tracking_number: str = "N/A",
    ) -> Tuple[str, str]:
        body = (
            heading("Order Shipped!")
            + greeting(user_name, f"great news! Your order <strong>{escape(order_number)}</strong> has been shipped.")
            + detail_table([
                ("Order Number", escape(order_number)),
                ("Tracking Number", escape(tracking_number)),
                ("Status", "In Transit"),
            ])
            + info_box("You can track your package using the tracking number above in your order history.")
        )
        html = wrap_email(
            "Order Shipped",
            body,
            preheader=f"Your order {order_number} has been shipped. Tracking: {tracking_number}",
        )
        text = f"""Order Shipped!

Hi {user_name},

Your order {order_number} has been shipped.
Tracking Number: {tracking_number}

Track your package from your order history.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 7. Order Delivered ───────────────────────────────────────────

    @staticmethod
    def render_order_delivered(
        user_name: str,
        order_number: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Order Delivered!")
            + greeting(user_name, f"your order <strong>{escape(order_number)}</strong> has been delivered.")
            + success_box("We hope you love your gift! If you have any issues, please raise a concern within 48 hours.")
            + detail_table([("Order Number", escape(order_number)), ("Status", "Delivered")])
        )
        html = wrap_email(
            "Order Delivered",
            body,
            preheader=f"Your order {order_number} has been delivered",
        )
        text = f"""Order Delivered!

Hi {user_name},

Your order {order_number} has been delivered.

If you have any issues, please raise a concern within 48 hours.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 8. Order Cancelled ───────────────────────────────────────────

    @staticmethod
    def render_order_cancelled(
        user_name: str,
        order_number: str,
        reason: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Order Cancelled")
            + greeting(user_name, f"your order <strong>{escape(order_number)}</strong> has been cancelled.")
            + detail_table([
                ("Order Number", escape(order_number)),
                ("Reason", escape(reason)),
                ("Status", "Cancelled"),
            ])
            + info_box("If you had already paid, a refund has been initiated to your wallet. It may take a few minutes to reflect.")
            + muted_text("If you have questions about this cancellation, please reach out to our support team.")
        )
        html = wrap_email(
            "Order Cancelled",
            body,
            preheader=f"Your order {order_number} has been cancelled",
        )
        text = f"""Order Cancelled

Hi {user_name},

Your order {order_number} has been cancelled.
Reason: {reason}

If you had already paid, a refund has been initiated to your wallet.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 9. Refund Processed ──────────────────────────────────────────

    @staticmethod
    def render_refund_processed(
        user_name: str,
        order_number: str,
        amount: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Refund Processed")
            + greeting(user_name, f"a refund for your order <strong>{escape(order_number)}</strong> has been processed.")
            + detail_table([
                ("Order Number", escape(order_number)),
                ("Refund Amount", f'<strong style="color:{BRAND_RED};">{escape(amount)}</strong>'),
                ("Credited To", "Your Wallet"),
            ])
            + success_box("The refund amount has been credited to your wallet balance.")
        )
        html = wrap_email(
            "Refund Processed",
            body,
            preheader=f"Refund of {amount} processed for order {order_number}",
        )
        text = f"""Refund Processed

Hi {user_name},

A refund of {amount} has been processed for order {order_number}.
The amount has been credited to your wallet.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 10. Return Requested ─────────────────────────────────────────

    @staticmethod
    def render_return_requested(
        user_name: str,
        order_number: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Return Request Received")
            + greeting(user_name, f"we have received your return request for order <strong>{escape(order_number)}</strong>.")
            + detail_table([("Order Number", escape(order_number)), ("Status", "Under Review")])
            + info_box("Our team will review your request and get back to you within <strong>24–48 hours</strong>.")
            + muted_text("You can check the return status anytime from your order history.")
        )
        html = wrap_email(
            "Return Request Received",
            body,
            preheader=f"Return request received for order {order_number}",
        )
        text = f"""Return Request Received

Hi {user_name},

We have received your return request for order {order_number}.
Our team will review it within 24-48 hours.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 11. Return Approved ──────────────────────────────────────────

    @staticmethod
    def render_return_approved(
        user_name: str,
        order_number: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Return Approved")
            + greeting(user_name, f"your return request for order <strong>{escape(order_number)}</strong> has been approved.")
            + success_box("Please pack the item securely. You will receive a separate email with the shipping label and instructions.")
            + detail_table([("Order Number", escape(order_number)), ("Status", "Return Approved")])
        )
        html = wrap_email(
            "Return Approved",
            body,
            preheader=f"Return approved for order {order_number}",
        )
        text = f"""Return Approved

Hi {user_name},

Your return for order {order_number} has been approved.
Please pack the item securely. Shipping instructions will follow.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 12. Return Rejected ──────────────────────────────────────────

    @staticmethod
    def render_return_rejected(
        user_name: str,
        order_number: str,
        reason: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Return Request Update")
            + greeting(user_name, f"we have reviewed your return request for order <strong>{escape(order_number)}</strong>.")
            + error_box(f"Unfortunately, we are unable to approve your return at this time.<br><strong>Reason:</strong> {escape(reason)}")
            + detail_table([("Order Number", escape(order_number)), ("Status", "Return Rejected")])
            + muted_text("If you have questions, please contact our support team.")
        )
        html = wrap_email(
            "Return Request Update",
            body,
            preheader=f"Return update for order {order_number}",
        )
        text = f"""Return Request Update

Hi {user_name},

We've reviewed your return request for order {order_number}.
Unfortunately, it was not approved.
Reason: {reason}

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 13. Customization Submitted (to admin) ───────────────────────

    @staticmethod
    def render_customization_submitted(
        admin_name: str,
        order_number: str,
        product_name: str,
        review_link: str = "#",
    ) -> Tuple[str, str]:
        body = (
            heading("New Customization for Review")
            + greeting(admin_name, f"a new customization has been submitted for approval.")
            + detail_table([
                ("Order", escape(order_number)),
                ("Product", escape(product_name)),
                ("Status", "Pending Review"),
            ])
            + cta_button("Review Customization", review_link)
        )
        html = wrap_email(
            f"Customization Review: Order {order_number}",
            body,
            preheader=f"New customization submitted for order {order_number}",
        )
        text = f"""New Customization for Review

Hi {admin_name},

A new customization has been submitted.
Order: {order_number}
Product: {product_name}

Review here: {review_link}

© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 14. Customization Approved ───────────────────────────────────

    @staticmethod
    def render_customization_approved(
        user_name: str,
        order_number: str,
        product_name: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Customization Approved!")
            + greeting(user_name, f"your customization for <strong>{escape(product_name)}</strong> has been approved.")
            + detail_table([
                ("Order", escape(order_number)),
                ("Product", escape(product_name)),
                ("Status", "Approved & Processing"),
            ])
            + success_box("Your order is now being processed with your custom design.")
        )
        html = wrap_email(
            "Customization Approved",
            body,
            preheader=f"Your customization for {product_name} has been approved",
        )
        text = f"""Customization Approved!

Hi {user_name},

Your customization for {product_name} (Order {order_number}) has been approved.
Your order is now being processed.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 15. Customization Rejected ───────────────────────────────────

    @staticmethod
    def render_customization_rejected(
        user_name: str,
        order_number: str,
        product_name: str,
        reason: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Customization Not Approved")
            + greeting(user_name, f"your customization for <strong>{escape(product_name)}</strong> was not approved.")
            + error_box(f"<strong>Reason:</strong> {escape(reason)}")
            + detail_table([
                ("Order", escape(order_number)),
                ("Product", escape(product_name)),
                ("Status", "Rejected — Order Cancelled"),
            ])
            + muted_text("The order has been cancelled and refunded. Please ensure your design meets our guidelines and try again.")
        )
        html = wrap_email(
            "Customization Not Approved",
            body,
            preheader=f"Customization update for {product_name}",
        )
        text = f"""Customization Not Approved

Hi {user_name},

Your customization for {product_name} (Order {order_number}) was not approved.
Reason: {reason}

The order has been cancelled and refunded.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 16. Dispute Raised ───────────────────────────────────────────

    @staticmethod
    def render_dispute_raised(
        user_name: str,
        order_number: str,
        case_id: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Dispute Received")
            + greeting(user_name, f"we have received your dispute for order <strong>{escape(order_number)}</strong>.")
            + detail_table([
                ("Case ID", escape(case_id)),
                ("Order", escape(order_number)),
                ("Status", "Under Review"),
            ])
            + info_box("Our support team acts as a neutral mediator. We will review your evidence and update you within <strong>24–48 hours</strong>.")
            + muted_text("You can track the status in your Order History.")
        )
        html = wrap_email(
            f"Dispute Received: Case {case_id}",
            body,
            preheader=f"Dispute received for order {order_number}, Case {case_id}",
        )
        text = f"""Dispute Received

Hi {user_name},

We have received your dispute for Order {order_number}.
Case ID: {case_id}

Our team will review and update you within 24-48 hours.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 17. Dispute Resolved ─────────────────────────────────────────

    @staticmethod
    def render_dispute_resolved(
        user_name: str,
        order_number: str,
        case_id: str,
        resolution: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Dispute Resolved")
            + greeting(user_name, f"your dispute for order <strong>{escape(order_number)}</strong> has been resolved.")
            + detail_table([
                ("Case ID", escape(case_id)),
                ("Order", escape(order_number)),
                ("Outcome", escape(resolution)),
            ])
            + success_box("If a refund or replacement was approved, a separate confirmation will follow shortly.")
        )
        html = wrap_email(
            f"Dispute Resolved: Case {case_id}",
            body,
            preheader=f"Dispute resolved for order {order_number}",
        )
        text = f"""Dispute Resolved

Hi {user_name},

Your dispute for Order {order_number} has been resolved.
Case ID: {case_id}
Outcome: {resolution}

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 18. Dispute Rejected ─────────────────────────────────────────

    @staticmethod
    def render_dispute_rejected(
        user_name: str,
        order_number: str,
        case_id: str,
        reason: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Dispute Update")
            + greeting(user_name, f"we have reviewed your dispute for order <strong>{escape(order_number)}</strong>.")
            + error_box(f"<strong>Status:</strong> Rejected<br><strong>Reason:</strong> {escape(reason or 'Does not meet policy criteria')}")
            + detail_table([
                ("Case ID", escape(case_id)),
                ("Order", escape(order_number)),
                ("Status", "Closed"),
            ])
            + muted_text("The case is now closed. If you believe this is an error, please contact support with additional evidence.")
        )
        html = wrap_email(
            f"Dispute Update: Case {case_id}",
            body,
            preheader=f"Dispute update for order {order_number}",
        )
        text = f"""Dispute Update

Hi {user_name},

Your dispute for Order {order_number} has been reviewed.
Case ID: {case_id}
Status: Rejected
Reason: {reason or 'Does not meet policy criteria'}

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 19. Product Request Approved ─────────────────────────────────

    @staticmethod
    def render_product_request_approved(
        user_name: str,
        product_name: str,
        admin_comments: str = "",
    ) -> Tuple[str, str]:
        body = (
            heading("Product Request Approved!")
            + greeting(user_name, f"your product request for <strong>{escape(product_name)}</strong> has been approved.")
            + detail_table([
                ("Product", escape(product_name)),
                ("Admin Comments", escape(admin_comments or "N/A")),
                ("Status", "Approved"),
            ])
            + success_box("A draft product has been created in your catalog for further configuration.")
        )
        html = wrap_email(
            f"Product Request Approved: {product_name}",
            body,
            preheader=f"Your product request for {product_name} has been approved",
        )
        text = f"""Product Request Approved!

Hi {user_name},

Your product request for '{product_name}' has been approved.
Admin Comments: {admin_comments or 'N/A'}

A draft product has been created in your catalog.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 20. Product Request Rejected ─────────────────────────────────

    @staticmethod
    def render_product_request_rejected(
        user_name: str,
        product_name: str,
        reason: str = "",
    ) -> Tuple[str, str]:
        body = (
            heading("Product Request Update")
            + greeting(user_name, f"we have reviewed your product request for <strong>{escape(product_name)}</strong>.")
            + error_box(f"<strong>Status:</strong> Rejected<br><strong>Reason:</strong> {escape(reason or 'Does not meet current catalog requirements.')}")
            + muted_text("If you have any questions, please contact the platform support team.")
        )
        html = wrap_email(
            f"Product Request Update: {product_name}",
            body,
            preheader=f"Product request update for {product_name}",
        )
        text = f"""Product Request Update

Hi {user_name},

Your product request for '{product_name}' was not approved.
Reason: {reason or 'Does not meet current catalog requirements.'}

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 21. Purchase Request Approved ────────────────────────────────

    @staticmethod
    def render_purchase_request_approved(
        user_name: str,
        amount: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Point Purchase Approved!")
            + greeting(user_name, f"your request to purchase <strong>{escape(amount)}</strong> points has been approved.")
            + detail_table([
                ("Points", escape(amount)),
                ("Credited To", "Your Vendor Wallet"),
                ("Status", "Approved"),
            ])
            + success_box("The balance has been credited to your vendor wallet.")
        )
        html = wrap_email(
            "Point Purchase Approved",
            body,
            preheader=f"Your point purchase of {amount} has been approved",
        )
        text = f"""Point Purchase Approved!

Hi {user_name},

Your request to purchase {amount} points has been approved.
The balance has been credited to your vendor wallet.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 22. Purchase Request Rejected ────────────────────────────────

    @staticmethod
    def render_purchase_request_rejected(
        user_name: str,
        amount: str,
        reason: str = "",
    ) -> Tuple[str, str]:
        body = (
            heading("Point Purchase Update")
            + greeting(user_name, f"we have reviewed your request to purchase <strong>{escape(amount)}</strong> points.")
            + error_box(f"<strong>Status:</strong> Rejected<br><strong>Reason:</strong> {escape(reason or 'Payment reference could not be verified.')}")
            + muted_text("If you have already made the payment, please contact support with the transaction details.")
        )
        html = wrap_email(
            "Point Purchase Update",
            body,
            preheader=f"Point purchase update for {amount}",
        )
        text = f"""Point Purchase Update

Hi {user_name},

Your request to purchase {amount} points was not approved.
Reason: {reason or 'Payment reference could not be verified.'}

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 23. Bulk Upload Summary ──────────────────────────────────────

    @staticmethod
    def render_bulk_upload_summary(
        user_name: str,
        filename: str,
        total_rows: int,
        success_count: int,
        failed_count: int,
    ) -> Tuple[str, str]:
        body = (
            heading("Bulk Upload Complete")
            + greeting(user_name, f"your bulk employee upload for <strong>{escape(filename)}</strong> has finished processing.")
            + detail_table([
                ("File", escape(filename)),
                ("Total Rows", str(total_rows)),
                ("Successful", f'<span style="color:#22C55E;font-weight:700;">{success_count}</span>'),
                ("Failed", f'<span style="color:#EF4444;font-weight:700;">{failed_count}</span>' if failed_count > 0 else "0"),
            ])
            + (success_box("All rows processed successfully!") if failed_count == 0
               else warning_box(f"<strong>{failed_count}</strong> row(s) failed. Check the Bulk Upload History dashboard for details."))
        )
        html = wrap_email(
            "Bulk Upload Complete",
            body,
            preheader=f"Bulk upload for {filename}: {success_count} succeeded, {failed_count} failed",
        )
        text = f"""Bulk Upload Complete

Hi {user_name},

Your bulk upload for '{filename}' has finished.

Total Rows: {total_rows}
Successful: {success_count}
Failed: {failed_count}

View details in the Bulk Upload History dashboard.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 24. Vendor Approval ──────────────────────────────────────────

    @staticmethod
    def render_vendor_approved(
        vendor_name: str,
        login_link: str,
    ) -> Tuple[str, str]:
        body = (
            heading("Vendor Application Approved!")
            + greeting(vendor_name, "congratulations! Your vendor application on the BIGGIFT platform has been approved.")
            + success_box("Your vendor account is now active. You can start adding products and managing your catalog.")
            + cta_button("Go to Dashboard", login_link)
        )
        html = wrap_email(
            "Vendor Approved",
            body,
            preheader=f"{vendor_name}, your vendor application has been approved!",
        )
        text = f"""Vendor Application Approved!

Hi {vendor_name},

Your vendor application has been approved.
You can now log in and start managing your catalog.

Dashboard: {login_link}

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text

    # ── 25. Password Reset Link (link-based, not OTP) ────────────────

    @staticmethod
    def render_password_reset(
        user_name: str,
        reset_link: str,
        expiry_hours: int = 24,
    ) -> Tuple[str, str]:
        body = (
            heading("Password Reset")
            + greeting(user_name, "we received a request to reset your password. Click below to create a new password:")
            + cta_button("Reset Password", reset_link)
            + paragraph(f'Or copy this link: <a href="{escape(reset_link)}" style="color:{BRAND_RED};word-break:break-all;font-size:13px;">{escape(reset_link)}</a>')
            + warning_box(f"This link will expire in <strong>{expiry_hours} hours</strong>.")
            + muted_text("If you didn't request this password reset, please ignore this email or contact support.")
        )
        html = wrap_email(
            "Password Reset Request",
            body,
            preheader="Reset your BIGGIFT password",
        )
        text = f"""Password Reset Request

Hi {user_name},

We received a request to reset your password.

Reset your password: {reset_link}

This link expires in {expiry_hours} hours.

Need help? Reach us at info@biggift.in
© 2026 BIGGIFT · Multi Marketing Company"""

        return html, text
