# Runbook: Order System Incidents

## 📋 Quick Info
- **Severity Level**: SEV-2
- **Service Area**: Orders / Fulfillment
- **Core Principle**: State consistency. Orders must not be lost or double-processed.

## 🔍 Symptoms
- **Alert**: `StuckOrdersDetected` (Orders in `PROCESSING` state for > 30 mins).
- **Alert**: `InvalidOrderStateTransition` (e.g., paid order moving to `CANCELLED`).
- **Symptom**: Customer reports order "paid" but no confirmation received.
- **Symptom**: Vendor reports "missing visual proof" for a paid order.

## 📈 Impact
- Users: Frustration, lack of transparency on gift status.
- Vendors: Delayed production, fulfillment errors.
- Business: Brand damage, increased support tickets.

## 🚀 Immediate Actions (First 5 Minutes)
1. **Identify Pattern**: Is this affecting specific SKUs, specific Vendors, or specific Payment Methods?
2. **Check Workers**: Verify that the background task workers (Celery/Temporal) are healthy and processing queues.
3. **Communicate**: Update the Support team so they can manage incoming inquiries.

## 🕵️ Investigation Steps
1. **State History**: Inspect the `order_history` table for affected orders to see the sequence of events.
2. **Payment Correlation**: Cross-reference the order with the `wallet_transactions` table to ensure payment was actually captured.
3. **Log Search**: Look for "State transition failed" or "Fulfillment error" in order service logs.
4. **Customization Check**: Ensure all required visual proofs and approvals are attached to the order record.

## 🛡️ Safe Mitigation Steps
1. **Retry Safe Transitions**: If orders are stuck due to a transient worker failure, clear the DLQ (Dead Letter Queue) after verifying the bug is fixed.
2. **Manual Intervention (Gated)**: If an order is stuck in `PROCESSING` but payment is confirmed, a Senior Admin can manually move it to `PAID` using the Admin panel.
3. **Refunds**: If an order cannot be unblocked and the customer is waiting, initiate a refund through the official `RefundService`.

## 🚫 What NOT To Do
- **Do NOT** delete order records.
- **Do NOT** manually move orders to `SHIPPED` or `FULFILLED` without proof of fulfillment.
- **Do NOT** ignore customization requirements when unblocking orders.

## 🔄 Recovery & Verification
1. **Reconciliation**: Run the `order-payment-sync` script to identify any other mismatched orders.
2. **Customer Notification**: Send "Correction" emails to affected users if their order flow was interrupted.
3. **Vendor Notification**: Ensure the vendor portal correctly reflects the updated status.

## 📜 Post-Incident Actions (RCA)
- Analyze why the state machine failed to transition.
- Improve monitoring for "Stuck" orders (reduce alert threshold).
- Review timeout settings for external fulfillment APIs.
