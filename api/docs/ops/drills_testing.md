# Runbook Drills & Testing (GameDays)

Runbooks are useless if they haven't been tested under pressure. Regular drills ensure the process is repeatable and on-call engineers are confident.

## 📍 Types of Drills

### 1. Table-Top Exercise (Theoretical)
- **Frequency**: Every Quarter.
- **Goal**: Walk through a SEV-1 scenario in a meeting room.
- **Outcome**: Identify logical gaps in the runbook.

### 2. GameDay (Practical - Staging)
- **Frequency**: Every 6 months.
- **Goal**: Inject a real failure (e.g., kill a database node, simulate a duplicate debit) in a staging environment.
- **Outcome**: Verify that alerts fire correctly and runbook steps lead to recovery.

### 3. Red-Team Drill (Security/Admin)
- **Frequency**: Annual.
- **Goal**: Simulate an insider threat or credential leak.
- **Outcome**: Validate detection latency and access revocation speed.

## 🤝 Participation
- Mandatory for all On-Call Engineers.
- Rotational participation for Product Managers and Customer Success (to test communication).
- SRE Lead acts as the "Game Master" (Injects failure, observes, takes notes).

## 📈 Success Criteria
1. **Time to Detect (TTD)**: Alert fires within expected SLAs.
2. **Time to Mobilize (TTM)**: Engineers are in the channel and role-designated.
3. **Execution Confidence**: Steps followed without "guesswork".
4. **Tool Reliability**: All mentioned tools/scripts are functional and accessible.

## 🔄 Updating Runbooks
- After every Drill or real Incident, the "Post-Incident RCA" MUST include a section: **"Runbook Updates Recieved"**.
- Update the `Last Updated` date in the runbook template.
