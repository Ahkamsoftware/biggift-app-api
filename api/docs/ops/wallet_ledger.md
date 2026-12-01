# Runbook: Wallet & Ledger Incidents

## 📋 Quick Info
- **Severity Level**: SEV-1
- **Service Area**: Wallets / Ledger
- **Core Principle**: Money > Uptime. Ledger integrity is absolute.

## 🔍 Symptoms
- **Alert**: `WalletBalanceMismatch` (System integrity check failure).
- **Alert**: `DuplicateDebitDetected` (Multiple debits for same order).
- **Alert**: `NegativeVendorBalance` (Vendor wallet below zero).
- **Symptom**: User reports balance is incorrect after a transaction.

## 📈 Impact
- Users: Unable to spend or incorrect funds displayed.
- Vendors: Loss of revenue or inability to fulfill orders.
- Business: Direct financial loss and legal/compliance risk.

## 🚀 Immediate Actions (First 5 Minutes)
1. **Declare SEV-1**: Financial incidents are always SEV-1 until proven otherwise.
2. **Freeze Operations**: Disable wallet debit/credit operations immediately if a systemic leak or mismatch is detected.
3. **Escalate**: Notify SRE Lead, Finance Ops, and CTO.
4. **Audit**: Take a snapshot of the current ledger state for forensics.

## 🕵️ Investigation Steps
1. **Identify Scope**: Is this affecting a single user, a single vendor (tenant), or the entire platform?
2. **Hash Verification**: Compare transaction chain hashes. Identify the first point of divergence.
3. **Log Review**: Search for `ERROR` or `CRITICAL` in the `wallet-service` logs specifically around the time of the first mismatch.
4. **Duplicate Search**: Search for multiple transactions with the same `idempotency_key` or `order_id`.

## 🛡️ Safe Mitigation Steps
1. **Isolate**: If the issue is limited to one vendor, disable operations only for that tenant.
2. **Replay (SAFE)**: After fixing the underlying bug, use the designated `ledger-reconciler` tool to replay missing events.
3. **Correction Entry**: If a balance must be adjusted, create a *new* ledger entry with the comment `INCIDENT_CORRECTION_[ID]`.

## 🚫 What NOT To Do
- **NEVER** manually update a balance field in the database. Balance must be derived from the ledger.
- **NEVER** delete ledger entries.
- **NEVER** perform silent fixes. All corrections must be auditable and communicated to Finance Ops.

## 🔄 Recovery & Verification
1. **Integrity Check**: Run the full ledger validation suite against the database.
2. **Balance Sync**: Ensure the materialized balance matches the sum of ledger entries.
3. **Stakeholder Approval**: Finance Ops must sign off on the reconciliation before unfreezing operations.

## 📜 Post-Incident Actions (RCA)
- Financial Audit: Verify every affected transaction.
- Code Review: Analyze the transaction state machine and idempotency logic.
- Timeline: Reconstruct precisely when the first mismatch occurred.
