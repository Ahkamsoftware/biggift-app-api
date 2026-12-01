# Runbook: Admin & Insider Incidents

## 📋 Quick Info
- **Severity Level**: SEV-1
- **Service Area**: Admin Operations / Internal Control
- **Core Principle**: Trust but verify. Dual control for critical actions.

## 🔍 Symptoms
- **Alert**: `MassRefundIssued` (High volume of refunds by single admin).
- **Alert**: `SuspiciousVoucherCreation` (Vouchers created for personal/non-client domains).
- **Alert**: `UnauthorizedConfigurationChange` (Direct DB update or bypass of CI/CD).
- **Symptom**: Admin logs show actions being performed at unusual times or from unusual locations.

## 📈 Impact
- Users: Potential loss of trust.
- Vendors: Fraudulent order creation or cancellation.
- Business: Direct financial theft, insider trading (vouchers), audit failure.

## 🚀 Immediate Actions (First 5 Minutes)
1. **Disable Admin Account**: Immediately revoke the suspect admin's access (remove from VPN, IdP, and App RBAC).
2. **Freeze Impacted Area**: If mass refunds are occurring, block the refund endpoint system-wide.
3. **Notify Compliance/HR**: Insider threats are potentially legal matters. Activate the internal investigation protocol.
4. **Preserve Logs**: Lock the `admin_audit_logs` specifically to prevent tampering.

## 🕵️ Investigation Steps
1. **Correlation**: Match the admin's IP/ID with the suspicious transactions.
2. **Dual-Control Check**: Was this action supposed to be peer-reviewed? Check the "Approval" link in the admin audit record.
3. **Entry Point Analysis**: Did the admin use the UI, a CLI tool, or direct DB access?
4. **Pattern Matching**: Look for other admins who may have "Approved" the suspect's actions (collusion check).

## 🛡️ Safe Mitigation Steps
1. **Rollback Actions**: Use the `admin-action-rollback` utility (if available) or selectively reverse ledger entries.
2. **Rotate Shared Credentials**: If the admin had access to shared secrets/API keys, rotate them immediately.
3. **Audit Remaining Admins**: High-level review of all admin actions in the last 24-48 hours.

## 🚫 What NOT To Do
- **Do NOT** confront the suspect before revoking access and preserving evidence.
- **Do NOT** assume a "mistake" is just a mistake if financial assets are involved.
- **Do NOT** use shared admin accounts for recovery; use a dedicated, hardware-secured "Recovery Admin".

## 🔄 Recovery & Verification
1. **Financial Reconciliation**: Ensure every cent moved by the rogue admin is accounted for or recovered.
2. **Access Audit**: Perform a full "clean slate" review of all admin permissions.
3. **Post-Incident Legal Review**: Document all evidence for potential legal action.

## 📜 Post-Incident Actions (RCA)
- Implement "Four-Eyes" principle for mass actions (refunds > $X, mass voucher creation).
- Improve alerting for "Off-hours" admin activity.
- Move from static roles to "Just-in-Time" (JIT) admin access.
