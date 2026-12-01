"""
Notification Templates

Simple text/HTML templates for emails.
"""


def get_submission_template(
    order_number: str, product_name: str, secure_link: str
) -> tuple[str, str]:
    subject = f"Action Required: New Customization for Order {order_number}"
    body = f"""
    New customization submitted for approval.
    
    Order: {order_number}
    Product: {product_name}
    
    Review here: {secure_link}
    """
    return subject, body


def get_approval_template(order_number: str, product_name: str) -> tuple[str, str]:
    subject = f"Approved: Your customization for Order {order_number}"
    body = f"""
    Good news! Your customization for {product_name} has been approved.
    
    Order: {order_number}
    Status: Processing
    """
    return subject, body


def get_rejection_template(
    order_number: str, product_name: str, reason: str
) -> tuple[str, str]:
    subject = f"Action Required: Customization Rejected for Order {order_number}"
    body = f"""
    Your customization for {product_name} was not approved.
    
    Reason: {reason}
    
    The order has been cancelled and refunded. Please ensure your design meets our guidelines and try again.
    """
    return subject, body


def get_order_cancelled_template(order_number: str, reason: str) -> tuple[str, str]:
    subject = f"Order Cancelled: {order_number}"
    body = f"""
    Your order {order_number} has been cancelled.
    
    Reason: {reason}
    
    If you have already paid, a refund has been initiated to your wallet.
    """
    return subject, body


def get_order_refund_template(order_number: str, amount: str) -> tuple[str, str]:
    subject = f"Refund Processed: Order {order_number}"
    body = f"""
    A refund of {amount} has been processed for your order {order_number}.
    
    The amount has been credited back to your wallet.
    """
    return subject, body


def get_return_requested_template(order_number: str) -> tuple[str, str]:
    subject = f"Return Requested: Order {order_number}"
    body = f"""
    We have received your return request for order {order_number}.
    
    Our team will review your request and get back to you within 24-48 hours.
    """
    return subject, body


def get_return_approved_template(order_number: str) -> tuple[str, str]:
    subject = f"Return Approved: Order {order_number}"
    body = f"""
    Your return request for order {order_number} has been approved.
    
    Please pack the item securely. You will receive a separate email with the shipping label and instructions.
    """
    return subject, body


def get_return_rejected_template(order_number: str, reason: str) -> tuple[str, str]:
    subject = f"Update regarding your return request for {order_number}"
    body = f"""
    We have reviewed your return request for order {order_number}.
    
    Unfortunately, we are unable to approve it at this time.
    
    Reason: {reason}
    
    If you have questions, please contact our support team.
    """
    return subject, body


def get_dispute_raised_template(order_number: str, case_id: str) -> tuple[str, str]:
    subject = f"Dispute Received: Case {case_id} (Order {order_number})"
    body = f"""
    We have received your dispute for Order {order_number}.
    
    Case ID: {case_id}
    
    Our support team acts as a neutral mediator. We will review your evidence and update you within 24-48 hours.
    
    You can track the status in your Order History.
    """
    return subject, body


def get_dispute_resolved_template(
    order_number: str, case_id: str, resolution: str
) -> tuple[str, str]:
    subject = f"Dispute Resolved: Case {case_id}"
    body = f"""
    Your dispute for Order {order_number} has been resolved.
    
    Outcome: {resolution}
    
    If a refund or replacement was approved, separate confirmation will follow shortly.
    """
    return subject, body


def get_dispute_rejected_template(
    order_number: str, case_id: str, reason: str
) -> tuple[str, str]:
    subject = f"Dispute Update: Case {case_id}"
    body = f"""
    We have reviewed your dispute for Order {order_number}.
    
    Status: REJECTED
    Reason: {reason or 'Does not meet policy criteria'}
    
    The case is now closed. If you believe this is an error, please contact support with additional evidence.
    """
    return subject, body


def get_product_request_approved_template(
    product_name: str, admin_comments: str
) -> tuple[str, str]:
    subject = f"Approved: Your Product Request for {product_name}"
    body = f"""
    Good news! Your product request for '{product_name}' has been approved.
    
    Admin Comments: {admin_comments or 'N/A'}
    
    A draft product has been created in your catalog for further configuration.
    """
    return subject, body


def get_product_request_rejected_template(
    product_name: str, reason: str
) -> tuple[str, str]:
    subject = f"Update: Your Product Request for {product_name}"
    body = f"""
    We have reviewed your product request for '{product_name}'.
    
    Status: REJECTED
    Reason: {reason or 'Does not meet current catalog requirements.'}
    
    If you have any questions, please contact the platform support team.
    """
    return subject, body


def get_purchase_request_approved_template(
    amount: str,
) -> tuple[str, str]:
    subject = f"Approved: Your Point Purchase Request for {amount}"
    body = f"""
    Good news! Your request to purchase {amount} points has been approved.
    
    The balance has been credited to your vendor wallet.
    """
    return subject, body


def get_purchase_request_rejected_template(amount: str, reason: str) -> tuple[str, str]:
    subject = f"Update: Your Point Purchase Request for {amount}"
    body = f"""
    We have reviewed your request to purchase {amount} points.
    
    Status: REJECTED
    Reason: {reason or 'Payment reference could not be verified.'}
    
    If you have already made the payment, please contact support with the transaction details.
    """
    return subject, body


def get_bulk_upload_summary_template(
    filename: str, total_rows: int, success_count: int, failed_count: int
) -> tuple[str, str]:
    subject = f"Bulk Upload Completed: {filename}"
    body = f"""
    Your bulk employee upload for file '{filename}' has finished processing.
    
    Summary:
    - Total Rows: {total_rows}
    - Successful: {success_count}
    - Failed: {failed_count}
    
    You can view detailed results in the Bulk Upload History dashboard.
    """
    return subject, body


def get_order_confirmed_template(order_number: str) -> tuple[str, str]:
    subject = f"Order Confirmed: {order_number}"
    body = f"""
    Your order {order_number} has been confirmed and is now being processed.
    
    We'll update you as soon as it's ready for shipment.
    """
    return subject, body


def get_order_shipped_template(
    order_number: str, tracking_number: str = "N/A"
) -> tuple[str, str]:
    subject = f"Order Shipped: {order_number}"
    body = f"""
    Great news! Your order {order_number} has been shipped.
    
    Tracking Number: {tracking_number}
    
    You can track your package using the link in your order history.
    """
    return subject, body


def get_order_delivered_template(order_number: str) -> tuple[str, str]:
    subject = f"Order Delivered: {order_number}"
    body = f"""
    Hooraay! Your order {order_number} has been delivered.
    
    We hope you love your gift! If you have any issues, please raise a dispute within 48 hours.
    """
    return subject, body
