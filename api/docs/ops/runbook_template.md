# Incident Name: [Insert Name]

## 📋 Quick Info
- **Severity Level**: [SEV-1 to SEV-4]
- **Service Area**: [e.g., Wallets, Orders, Auth]
- **Last Updated**: [YYYY-MM-DD]

## 🔍 Symptoms
*Describe what the alerts or monitoring dashboards are showing.*
- alert: [Alert Name]
- status: [e.g., Firing]
- metric: [e.g., 5xx error rate > 5%]

## 📉 Impact
*Who is affected and how?*
- Users: [e.g., All users, Specific Tenant]
- Features: [e.g., Checkout, Login]
- Potential Loss: [e.g., Money leakage, Data loss]

## 🚀 Immediate Actions (First 5 Minutes)
1. **Verify**: Confirm the alert is not a false positive.
2. **Acknowledge**: Mark the incident as acknowledged in the tracking system.
3. **Communicate**: Notify the internal operations channel.
4. **Identify**: Determine if a rolling deployment or config change triggered this.
5. **Protect**: If financial data is at risk, follow the "Freeze" procedure defined in the specific runbook.

## 🕵️ Investigation Steps
1. Check [Logs/Dashboard Name] for [Specific Pattern].
2. Run query: `[System Query - High Level Description]` to identify affected records.
3. Verify tenant isolation: Is this affecting one tenant or multiple?

## 🛡️ Safe Mitigation Steps
1. [Step 1: e.g., Roll back recent config change]
2. [Step 2: e.g., Scale up background workers]
3. [Step 3: e.g., Enable maintenance mode for specific feature]

## 🚫 What NOT To Do
- **Do NOT** perform manual DB updates on production without a second engineer's approval.
- **Do NOT** delete ledger entries.
- **Do NOT** ignore the audit log requirement.

## 🔄 Recovery & Verification
1. **Validate**: Check metrics to ensure they have returned to normal.
2. **Double-Check**: Manually verify a sample of affected records.
3. **Inform**: Notify stakeholders that the incident is mitigated.

## 📜 Post-Incident Actions (RCA)
- Schedule RCA meeting within 48 hours.
- Perform timeline reconstruction.
- Identify "Root Cause" vs "Trigger".
