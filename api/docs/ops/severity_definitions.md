# Severity Level Definitions & Escalation

This document defines how BigWish incidents are classified and the corresponding escalation procedures.

## 🚨 Severity Levels

| Severity | Definition | Examples |
| :--- | :--- | :--- |
| **SEV-1** | **Critical Impact**<br>Money at risk, ledger mismatch, data leak, total system outage. | Duplicate debits, leaked API keys, database corruption. |
| **SEV-2** | **Major Impact**<br>Core feature down, orders blocked for multiple tenants. | Orders stuck in 'PROCESSING', checkout failing, vendor portal down. |
| **SEV-3** | **Degraded State**<br>Partial degradation, minor features failing. | Notifications delayed, report generation slow, single tenant issues. |
| **SEV-4** | **Minor/Cosmetic**<br>Non-blocking issues, UI glitches. | Typos in emails, dashboard visual bugs. |

## ⚖️ Who Can Declare a SEV-1?

- Any On-Call Engineer.
- Operations Lead.
- CTO / Head of Engineering.
- *When in doubt, declare SEV-1 and downgrade later.*

## 📈 Escalation Matrix

| Level | Initial Response | Escalation Trigger | Escalation Target |
| :--- | :--- | :--- | :--- |
| **SEV-1** | Immediately (T+0 mins) | No resolution in 15 mins | CTO, SRE Lead, PR/Legal |
| **SEV-2** | Within 15 mins | No resolution in 60 mins | Engineering Manager |
| **SEV-3** | Within 4 hours | No resolution in 24 hours | Product Manager |
| **SEV-4** | Next business day | N/A | Backlog |

## 📞 When to Wake People Up

- **SEV-1 & SEV-2**: Wake up the designated on-call engineer and their backup immediately.
- **SEV-1**: Inform leadership (CEO/CTO) if money is actively leaking or data is compromised.
- **Out-of-Hours**: Only SEV-1 and SEV-2 require immediate out-of-hours response.
