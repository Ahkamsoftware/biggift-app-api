# Product Customization Engine - Deep Design

## 1. Engine Philosophy

The BigWish Customization Engine is a server-side orchestrated system designed to ensure that "what the user sees is what the vendor produces." It moves away from client-side dynamic rendering to a strictly audited visual proofing lifecycle.

### 1.1 Branding Area Model

A **Branding Area** is a metadata definition attached to a product that defines the "legal boundaries" of customization.

| Attribute | Logic |
| :--- | :--- |
| **Identifier** | Machine-readable ID (e.g., `front_center`). |
| **Type** | Enum: `TEXT`, `LOGO`, `BOTH`. |
| **Pricing** | `FIXED` ($50 per print) or `PERCENTAGE` (+5% of base price). |
| **Coordinates** | Normalized X/Y coordinates for preview rendering. |
| **Constraints** | Max characters, allowed fonts, max logo file size (MB), min DPI. |

## 2. Customization Lifecycle

```mermaid
sequenceDiagram
    participant U as Normal User
    participant F as Frontend
    participant B as Backend
    participant E as Rendering Engine (S3)
    participant A as Admin/Vendor Admin

    U->>F: Upload Logo / Enter Text
    F->>B: Submit Customization Preview
    B->>E: Generate Low-Res Preview
    E-->>F: Display Preview to User
    U->>F: Place Order
    B->>B: Freeze Customization Data
    B->>E: Generate High-Res Legally Binding Proof
    E-->>B: Store S3 Path & SHA-256 Hash
    B->>A: Notify for Approval
    A->>B: Review & Approve
    B->>B: Set Status: APPROVED (Immutable)
```

## 3. High-Res Proof Generation

To avoid disputes, the platform generates a "Production Proof" (High-Res PNG/PDF) immediately after order placement.

*   **Vector Support**: Logo uploads prefer SVG/AI/EPS. Raster images (PNG/JPG) are checked for DPI minimums.
*   **Composition Engine**: Backend uses `Pillow` or `ImageMagick` to overlay user assets onto high-res product templates using the `BrandingArea` coordinates.
*   **Non-Repudiation**: The resulting proof is hashed (SHA-256). Any attempt to change the customization data after approval will result in a hash mismatch, failing the audit check.

## 4. Pricing Rules

Pricing is never calculated on the frontend.
1.  **Base Price**: From `ProductVariant`.
2.  **Customization Fee**: Sum of all active `BrandingAreas` used in the order.
3.  **Quantity Discount**: Tiered pricing defined in `ProductSpecs`.
4.  **Final Calculation**: `(Base + CustomizationFees) * Quantity - Discounts`.

## 5. Media Mapping & Multi-Color Rendering

*   **Color-Specificity**: Branding areas can be color-specific. A logo on a "White T-Shirt" might use CMYK black, whereas on a "Black T-Shirt" it might require a white underbase.
*   **Texture Overlays**: Proofs use "multiply" or "screen" blending modes to simulate how ink interacts with product textures (e.g., fabric grain or metallic sheen).

## 6. Customization Request Workflow (B2B)

For complex B2B requests that don't fit standard products:
1.  Vendor Admin submits a "Custom Request" with reference images.
2.  Platform Admin reviews and creates a "Draft Product" visible only to that Vendor.
3.  Vendor Admin approves the draft, and it enters the standard shopping flow.
