# Runbook: Customization & Visual Proof Incidents

## 📋 Quick Info
- **Severity Level**: SEV-2
- **Service Area**: Customizations / Digital Assets
- **Core Principle**: Proof immutability. No proof = No production.

## 🔍 Symptoms
- **Alert**: `VisualProofMissing` (Order paid but no proof ID linked).
- **Alert**: `ProofHashMismatch` (Proof asset integrity check failed).
- **Alert**: `ApprovalWithoutProof` (Customization approved but missing proof asset).
- **Symptom**: User/Vendor reports gift preview is blank or broken.
- **Symptom**: Customer dispute regarding mismatched physical product vs approved proof.

## 📈 Impact
- Users: Gifts produced with incorrect designs.
- Vendors: Wasted material, production delays.
- Business: Legal disputes, refund costs, brand damage.

## 🚀 Immediate Actions (First 5 Minutes)
1. **Identify Impact Range**: Is the S3/Storage bucket inaccessible, or is it a database integrity issue?
2. **Pause Production**: Send a "Hold Production" signal to affected vendors via the Admin notification system.
3. **Escalate**: Notify the Product Design Lead and Vendor Relations Team.

## 🕵️ Investigation Steps
1. **Hash Verification**: Compare the `stored_hash` in the database with the `calculated_hash` of the asset in storage.
2. **Audit Trails**: Inspect who approved the customization and at what timestamp.
3. **Storage Logs**: Check S3/Cloud Storage logs for `404 Not Found` or `403 Access Denied` errors.
4. **Dispute Reconstruction**: If a dispute is raised, pull the historical "Approval Snapshot" (the exact image shown to user at time of click).

## 🛡️ Safe Mitigation Steps
1. **Recover from Backup**: If proofs are missing from storage but hashes exist, attempt recovery from the secondary (DR) bucket.
2. **Request Re-upload**: If proof is unrecoverable, move the customization back to `PENDING_USER_IMAGE` and notify the customer.
3. **Validation Bypass (FORBIDDEN)**: Do NOT bypass proof requirements during production unless explicitly authorized by CTO for emergency override.

## 🚫 What NOT To Do
- **Do NOT** replace a proof image after it has been approved by a customer.
- **Do NOT** delete customization history.
- **Do NOT** assume a missing image is just a "UI bug" without checking the storage backend.

## 🔄 Recovery & Verification
1. **Visual Spot Check**: Senior Admin must spot-check 5% of "recovered" proofs.
2. **Vendor Handshake**: Confirm with vendors that they have received the updated/fixed proof IDs.
3. **Customer Confirmation**: If re-upload was required, ensure the customer confirms the new proof.

## 📜 Post-Incident Actions (RCA)
- Improve storage redundancy (multi-region).
- Implement automated hash-checking for all uploaded proofs at rest.
- Review the "Point of Approval" logic to ensure proof presence is a hard block.
