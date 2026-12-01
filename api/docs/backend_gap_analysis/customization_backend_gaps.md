# Product Customization Backend Gaps - Tech Audit Report

## 1. Printing Technique & Area Definition
*   **UI Feature**: "Branding Area" selector in the Product Wizard.
*   **Backend Missing Field**: `Product.branding_areas` (JSON list of coordinates, max colors, and technique e.g., "Embroidery", "Silk Screen").
*   **Status**: **GAP**. Backend currently only tracks `description` and `price`. It cannot programmatically restrict customization based on technique-specific constraints.

## 2. Branding Asset Management
*   **UI Feature**: Customer logo upload for mockups.
*   **Backend Missing Logic**: Association of a `Media` object with a specific `OrderItem` customization state. 
*   **Status**: **PARTIAL**. Images can be uploaded to Cloudinary, but the link between a specific order's "customized logo" and the "origination asset" is not strictly modeled in `app/orders/models.py`.

## 3. Dynamic Upcharge Persistence
*   **UI Feature**: Real-time price update based on logo colors.
*   **Backend Missing Logic**: Price recalculation validator.
*   **Status**: **CRITICAL GAP**. The frontend calculates that 3 colors = +₹50. When the order is submitted, the backend accepts the total price from the frontend without re-validating the customization logic against the product's price-rule-book.

## 4. Visual Proof State Machine
*   **UI Feature**: "Approval Workflow" for mockups before production.
*   **Backend Missing Workflow**: A state machine for `CustomizationProof` (states: `UPLOADED`, `SENT_TO_CLIENT`, `CLIENT_APPROVED`, `REJECTED_REVISION`).
*   **Status**: **MISSING**. No table or API currently manages the lifecycle of visual proofs between the Admin and the Client.

## 5. Production Specification Export
*   **UI Feature**: "Export for Vendor" (Download print-ready PDF/ZIP).
*   **Backend Missing Logic**: Automated generation of a "Production Sheet" containing the SKU, Variant, Customization Options, and High-Res Vector link.
*   **Status**: **MISSING**. This is currently a manual manual communication process via email.
