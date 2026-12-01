# Order Management System - Technical Analysis

## 1. System Philosophy

The Order Management System (OMS) in BigWish is the primary revenue engine. It is designed to handle both B2C (Normal User) and B2B (Vendor Employee) flows with equal reliability.

## 2. Order Lifecycle & Status Flow

The system enforces a strict directed graph for order states.

| Status | Type | Trigger |
| :--- | :--- | :--- |
| **DRAFT** | Initial | Item added to cart (internal state). |
| **PENDING_PAYMENT** | Transitional | Checkout initiated, Razorpay order created. |
| **PAYMENT_CONFIRMED** | Committed | Razorpay webhook success. |
| **PENDING_APPROVAL** | Workflow | Manual review required (Customization orders). |
| **PROCESSING** | Operational | Admin/Vendor acknowledges and starts production. |
| **DISPATCHED** | Operational | Tracking number added. |
| **DELIVERED** | Terminal | Delivery confirmed or courier API callback. |
| **CANCELLED** | Terminal | User or Admin cancel (Refunds triggered). |

## 3. Order Types

### 3.1 Normal User Orders (B2C)
*   **Payment**: 100% Pre-paid via Razorpay.
*   **Customization**: User-created proofs must be verified by Platform Admin.

### 3.2 Brand Store Voucher Orders (B2B)
*   **Payment**: Paid via Biggy Points from User Wallet.
*   **Top-up**: If points < total, user pays the difference via Razorpay.
*   **Approval Chain**: Orders may require approval from the Vendor Admin if they exceed a certain budget (Configurable).

## 4. Delivery Features

### 4.1 Delivery Extension
Admins can extend the "Expected Delivery Date" due to production delays.
*   **Audit**: Stores `original_date`, `new_date`, and `extension_reason`.
*   **Notification**: Triggers a "Delay Alert" email to the user.

### 4.2 Status Tracking
*   **Polling**: Backend job polls Courier APIs (Shiprocket/BlueDart) every 4 hours.
*   **Push**: Webservices receive updates from courier partners via webhooks.

## 5. Approval Chain (Customization Workflow)

For any product with `is_customizable = True`:
1.  Order stays in `PENDING_APPROVAL` after payment.
2.  Admin reviews `VisualProof`.
3.  **Approve**: Order moves to `PROCESSING`.
4.  **Reject**: Moves to `REJECTED`. User is notified to "Resubmit Design" (clones the order or keeps it open for edit).

## 6. Financial Integrity

*   **Idempotency**: `payment_id` is unique and checked before committing ledger entries.
*   **Denormalization**: Shipping address and Product details are snapshotted in `OrderItems` to ensure historical records remain accurate even if master data changes.
