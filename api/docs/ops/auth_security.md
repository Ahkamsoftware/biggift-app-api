# Runbook: Auth & Security Incidents

## 📋 Quick Info
- **Severity Level**: SEV-1
- **Service Area**: Authentication / RBAC / Security
- **Core Principle**: Confidentiality > Availability. When in doubt, lock it down.

## 🔍 Symptoms
- **Alert**: `LoginBruteForceDetected` (High failure rate from same IP/Range).
- **Alert**: `TokenReplayDetected` (Suspicious JWT signature patterns).
- **Alert**: `SuddenAdminPermissionChange` (Unexpected grant of 'SuperUser' role).
- **Symptom**: User reports their wallet was drained without their action.
- **Symptom**: Unauthorized access to another tenant's order data.

## 📈 Impact
- Users: Identity theft, loss of funds.
- Business: Catastrophic data breach, legal liability, termination of partnerships.
- Compliance: Mandatory disclosure (GDPR/SOC2) depending on scope.

## 🚀 Immediate Actions (First 5 Minutes)
1. **Declare SEV-1**: Security incidents are priority zero.
2. **Lock Suspect Accounts**: Immediately disable any accounts showing suspicious refund or withdrawal activity.
3. **Revoke Sessions**: Execute the global session revocation script for the affected user pool/tenant.
4. **Isolate Evidence**: Create a disk/database snapshot immediately. Do NOT restart services if memory-resident forensics are needed.
5. **Notify Security Lead**: Activate the specialized security response team.

## 🕵️ Investigation Steps
1. **Source Identification**: Locate the originating IP addresses, User-Agents, and API keys involved.
2. **Scope of Access**: Analyze logs to see what data was accessed. Look for `GET /orders` for non-owned tenants.
3. **Privilege Escalation**: Check `audit_logs` for `GrantRole` or `UpdatePermission` actions not linked to a valid change request.
4. **Credential Stuffing Check**: Are the failures across many users or concentrated?

## 🛡️ Safe Mitigation Steps
1. **IP Blocking**: Block attacking IPs at the WAF/Gateway level.
2. **Token Rotation**: Rotate the JWT signing keys if a leak is suspected (⚠️ This will log out ALL users).
3. **Rollback Permissions**: Revert the `rbac_permissions` table to the last known good state.
4. **Force Password Reset**: For affected accounts, reset passwords and invalidate all existing MFA sessions.

## 🚫 What NOT To Do
- **Do NOT** delete logs.
- **Do NOT** tip off the attacker (e.g., via public status pages with specific details).
- **Do NOT** assume the "fix" in code is enough; investigate how they got in first.

## 🔄 Recovery & Verification
1. **Vulnerability Scan**: Once mitigated, run a targeted scan for the entry point.
2. **Audit Finalization**: Ensure every affected user is identified.
3. **Phased Login Restore**: Re-enable login functionality in stages if it was globally disabled.

## 📜 Post-Incident Actions (RCA)
- Detailed Forensic Report: Mapping the attacker's path.
- Legal Strategy: Determine if data breach notifications are required.
- Hardening: Identify specific structural changes (e.g., move to hardware-bound tokens) to prevent recurrence.
