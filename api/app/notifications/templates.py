"""
Notification Templates

Bridges notification service calls to the branded EmailTemplateService.
Each function returns (subject, html_body) for backward compatibility.
"""

from app.core.email.templates import EmailTemplateService

_tpl = EmailTemplateService


def get_submission_template(
    order_number: str, product_name: str, secure_link: str
) -> tuple[str, str]:
    subject = f"Action Required: New Customization for Order {order_number}"
    html, _ = _tpl.render_customization_submitted(
        admin_name="Admin",
        order_number=order_number,
        product_name=product_name,
        review_link=secure_link,
    )
    return subject, html


def get_approval_template(order_number: str, product_name: str) -> tuple[str, str]:
    subject = f"Approved: Your customization for Order {order_number}"
    html, _ = _tpl.render_customization_approved(
        user_name="Customer",
        order_number=order_number,
        product_name=product_name,
    )
    return subject, html


def get_rejection_template(
    order_number: str, product_name: str, reason: str
) -> tuple[str, str]:
    subject = f"Action Required: Customization Rejected for Order {order_number}"
    html, _ = _tpl.render_customization_rejected(
        user_name="Customer",
        order_number=order_number,
        product_name=product_name,
        reason=reason,
    )
    return subject, html


def get_order_cancelled_template(order_number: str, reason: str) -> tuple[str, str]:
    subject = f"Order Cancelled: {order_number}"
    html, _ = _tpl.render_order_cancelled(
        user_name="Customer",
        order_number=order_number,
        reason=reason,
    )
    return subject, html


def get_order_refund_template(order_number: str, amount: str) -> tuple[str, str]:
    subject = f"Refund Processed: Order {order_number}"
    html, _ = _tpl.render_refund_processed(
        user_name="Customer",
        order_number=order_number,
        amount=amount,
    )
    return subject, html


def get_return_requested_template(order_number: str) -> tuple[str, str]:
    subject = f"Return Requested: Order {order_number}"
    html, _ = _tpl.render_return_requested(
        user_name="Customer",
        order_number=order_number,
    )
    return subject, html


def get_return_approved_template(order_number: str) -> tuple[str, str]:
    subject = f"Return Approved: Order {order_number}"
    html, _ = _tpl.render_return_approved(
        user_name="Customer",
        order_number=order_number,
    )
    return subject, html


def get_return_rejected_template(order_number: str, reason: str) -> tuple[str, str]:
    subject = f"Update regarding your return request for {order_number}"
    html, _ = _tpl.render_return_rejected(
        user_name="Customer",
        order_number=order_number,
        reason=reason,
    )
    return subject, html


def get_dispute_raised_template(order_number: str, case_id: str) -> tuple[str, str]:
    subject = f"Dispute Received: Case {case_id} (Order {order_number})"
    html, _ = _tpl.render_dispute_raised(
        user_name="Customer",
        order_number=order_number,
        case_id=case_id,
    )
    return subject, html


def get_dispute_resolved_template(
    order_number: str, case_id: str, resolution: str
) -> tuple[str, str]:
    subject = f"Dispute Resolved: Case {case_id}"
    html, _ = _tpl.render_dispute_resolved(
        user_name="Customer",
        order_number=order_number,
        case_id=case_id,
        resolution=resolution,
    )
    return subject, html


def get_dispute_rejected_template(
    order_number: str, case_id: str, reason: str
) -> tuple[str, str]:
    subject = f"Dispute Update: Case {case_id}"
    html, _ = _tpl.render_dispute_rejected(
        user_name="Customer",
        order_number=order_number,
        case_id=case_id,
        reason=reason,
    )
    return subject, html


def get_product_request_approved_template(
    product_name: str, admin_comments: str
) -> tuple[str, str]:
    subject = f"Approved: Your Product Request for {product_name}"
    html, _ = _tpl.render_product_request_approved(
        user_name="Vendor",
        product_name=product_name,
        admin_comments=admin_comments,
    )
    return subject, html


def get_product_request_rejected_template(
    product_name: str, reason: str
) -> tuple[str, str]:
    subject = f"Update: Your Product Request for {product_name}"
    html, _ = _tpl.render_product_request_rejected(
        user_name="Vendor",
        product_name=product_name,
        reason=reason,
    )
    return subject, html


def get_purchase_request_approved_template(
    amount: str,
) -> tuple[str, str]:
    subject = f"Approved: Your Point Purchase Request for {amount}"
    html, _ = _tpl.render_purchase_request_approved(
        user_name="Vendor",
        amount=amount,
    )
    return subject, html


def get_purchase_request_rejected_template(amount: str, reason: str) -> tuple[str, str]:
    subject = f"Update: Your Point Purchase Request for {amount}"
    html, _ = _tpl.render_purchase_request_rejected(
        user_name="Vendor",
        amount=amount,
        reason=reason,
    )
    return subject, html


def get_bulk_upload_summary_template(
    filename: str, total_rows: int, success_count: int, failed_count: int
) -> tuple[str, str]:
    subject = f"Bulk Upload Completed: {filename}"
    html, _ = _tpl.render_bulk_upload_summary(
        user_name="Admin",
        filename=filename,
        total_rows=total_rows,
        success_count=success_count,
        failed_count=failed_count,
    )
    return subject, html


def get_order_confirmed_template(order_number: str) -> tuple[str, str]:
    subject = f"Order Confirmed: {order_number}"
    html, _ = _tpl.render_order_confirmed(
        user_name="Customer",
        order_number=order_number,
    )
    return subject, html


def get_order_shipped_template(
    order_number: str, tracking_number: str = "N/A"
) -> tuple[str, str]:
    subject = f"Order Shipped: {order_number}"
    html, _ = _tpl.render_order_shipped(
        user_name="Customer",
        order_number=order_number,
        tracking_number=tracking_number,
    )
    return subject, html


def get_order_delivered_template(order_number: str) -> tuple[str, str]:
    subject = f"Order Delivered: {order_number}"
    html, _ = _tpl.render_order_delivered(
        user_name="Customer",
        order_number=order_number,
    )
    return subject, html
