# Runbook: Notification & Event Failures

## 📋 Quick Info
- **Severity Level**: SEV-3
- **Service Area**: Notifications / Event Bus
- **Core Principle**: Deliver exactly once if possible, at least once always. Tenant isolation is mandatory.

## 🔍 Symptoms
- **Alert**: `NotificationBacklogHigh` (Queue size > 10,000).
- **Alert**: `HighNotificationFailureRate` (Retry count increasing).
- **Alert**: `DeadLetterQueueGrowth` (Events moving to DLQ).
- **Symptom**: Users reporting they haven't received confirmation emails.
- **Symptom**: Vendors reporting they are not getting new order alerts.

## 📈 Impact
- Users: Confusion about order status.
- Vendors: Delayed fulfillment due to lack of alerts.
- Business: Tenant isolation risk (user in Tenant A getting notified about Tenant B).

## 🚀 Immediate Actions (First 5 Minutes)
1. **Check Provider Health**: Verify status of third-party providers (e.g., SendGrid, Twilio, AWS SNS).
2. **Verify Queue Health**: Check RabbitMQ/Redis/SQS for memory pressure or worker starvation.
3. **Mute Non-Essential**: If the system is overloaded, temporarily disable marketing/non-essential notifications.

## 🕵️ Investigation Steps
1. **Tenant Isolation Check**: Sample the headers of failing notifications. Are they all from the same tenant or multi-tenant?
2. **Error Pattern**: Check logs for `RateLimitExceeded`, `AuthenticationFailed`, or `TemplateNotFound`.
3. **Retry Storm Assessment**: Are we retrying too fast? Check the exponential backoff configuration.
4. **DLQ Inspection**: Peek at a few messages in the Dead Letter Queue to see if the payload is malformed.

## 🛡️ Safe Mitigation Steps
1. **Scale Workers**: Increase the number of consumer instances for the problematic queue.
2. **Drain/Clear Queue**: If a "Notification Storm" (e.g., loop) is detected, purge the queue after saving a sample for RCA.
3. **Replay DLQ**: Once the underlying issue is fixed, move messages from DLQ back to the main queue for processing.

## 🚫 What NOT To Do
- **Do NOT** replay events without verifying those events haven't already succeeded (check audit logs).
- **Do NOT** disable all notifications unless a critical tenant-isolation leak is detected.
- **Do NOT** ignore the backlog until it fills the disk/memory.

## 🔄 Recovery & Verification
1. **Backlog Clearance**: Monitor the queue size until it returns to "normal" levels.
2. **Delivery Confirmation**: Cross-reference the event bus with the provider's delivery logs for a small sample.
3. **Stakeholder Update**: Inform Support that the backlog has been cleared.

## 📜 Post-Incident Actions (RCA)
- Implement circuit breakers for third-party providers.
- Review notification retry logic and backoff strategy.
- Add "Tenant ID" validation at the consumer layer to prevent cross-tenant leaks.
