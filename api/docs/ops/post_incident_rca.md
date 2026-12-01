# Post-Incident Review (RCA) Process

The goal of an RCA is not to assign blame, but to ensure the same incident never happens twice.

## 🏁 The RCA Timeline
1. **Incident Resolved**: T+0.
2. **Timeline Reconstruction**: T+24 hours (On-call engineer drafts the sequence of events).
3. **RCA Meeting**: T+48 hours (Include engineering, product, and affected stakeholders).
4. **Action Items Created**: T+72 hours.
5. **Report Finalized**: T+5 days.

## 📝 RCA Template

### 1. Incident Overview
- **Summary**: 1-2 sentences on what happened.
- **Severity**: SEV-X.
- **Impact**: Quantified (e.g., "$5,000 at risk", "200 users affected").

### 2. Timeline (The "What")
- **[Time]**: Incident triggered by [Action/Event].
- **[Time]**: First alert firing.
- **[Time]**: On-call engineer acknowledged.
- **[Time]**: Incident mitigated.

### 3. Analysis (The "Why")
- **The Trigger**: The immediate event that caused the failure (e.g., "A bad config change").
- **Root Cause**: The underlying system or process flaw (e.g., "Lack of validation in the config service").
- **Detection Gap**: Why wasn't it caught earlier? (e.g., "Alert threshold was too high").

### 4. Corrective Actions (The "Next")
- **Bugs/Fixes**: Immediate code changes.
- **Process Fixes**: Changes to how we work.
- **Prevention**: What stops this class of incident forever?

## 🧠 Core RCA Principles
- **Blame is Forbidden**: We assume everyone acted with the best information they had.
- **Process Over People**: If a human made a mistake, the process failed to protect them.
- **"The 5 Whys"**: Keep asking "Why" until you hit a structural or cultural issue.
