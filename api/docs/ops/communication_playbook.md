# Communication Playbook: Controlling the Narrative

In an incident, clear communication is as important as the technical fix. This playbook ensures internal alignment and external trust.

## 📍 Internal Communication Rules

1. **Designate a Communications Lead**: For SEV-1/SEV-2, one person is responsible for updates. The technical lead fixes; the comms lead talks.
2. **Channel Discipline**: Use a dedicated incident channel. Keep it professional and focused.
3. **Drafting Updates**: Updates should be shared every 30 mins (SEV-1) or 60 mins (SEV-2).
4. **"Hold the Line"**: Do NOT share speculative causes in broad channels until the Root Cause is verified.

## 🤝 Vendor Communication

- **Who**: Vendor Success Managers or designated Ops Lead.
- **What**: Concise impact statement + expected resolution time (if known) + mitigation required from their side (e.g., "Pause production").
- **Tone**: Partnership-focused, transparent, and authoritative.

## 👤 Customer Communication

- **Who**: Support Lead / Customer Lifecycle Manager.
- **What**: Focus on the *user benefit* (e.g., "We are protecting your wallet balance"). Avoid technical jargon like "database deadlocks".
- **Channels**: In-app banners, email (if critical), and status page.

## 🚫 What NOT To Say

- **NEVER** blame a specific team or person (even internally).
- **NEVER** promise a fixed time of resolution (ETR) unless 100% certain.
- **NEVER** use words like "catastrophie", "lost everything", or "hacked" until officially confirmed by Legal/Security.
- **NEVER** say "It's just a small bug" if money is involved.

## 📊 Status Page Cadence

| Severity | First Update | Follow-up Frequency | Closing Statement |
| :--- | :--- | :--- | :--- |
| **SEV-1** | < 15 mins | Every 30 mins | Summary of impact + RCA timeline |
| **SEV-2** | < 30 mins | Every 60 mins | Root cause summary |
| **SEV-3** | Opt-in | As needed | N/A |
| **SEV-4** | No update | N/A | N/A |
