# Vendor Employee Module - Enterprise Analysis

## 1. Module Purpose
The fulfillment portal for employees working under a Vendor (Brand Store). It allows them to manage store operations, process orders, and manage inventory at the storefront level.

*   **Real World Example**: A warehouse manager at "The Souled Store" (a vendor on BigWish) processing 200 orders for a corporate "Welcome Kit" bundle.

## 2. User Flow Diagram Explanation (Text)
1.  **Login**: Accesses the Vendor Control Panel with "Staff" permissions.
2.  **Order Processing**: Views orders specific to their brand store.
3.  **Shipment**: Generates shipping labels and updates tracking IDs.
4.  **Inventory**: Updates stock levels for specific SKUs (Product Variants).
5.  **Support**: Responds to customer queries related to their products.

## 3. Dashboard Metrics
*   **Averge Fulfillment Time**: Time from Order Confirmed to Dispatched.
*   **Stock-out Rate**: Percentage of catalog items with zero inventory.
*   **Return/RTO Ratio**: Number of returned orders vs total delivered.

## 4. Key Features
*   **Bulk Label Printing**: Thermal printer optimized PDFs for batch shipping.
*   **Inventory Thresholds**: Global settings to auto-hide products when stock drops below `X` units.
*   **Order Filter Engine**: Group orders by "Customization Pending", "Print Ready", and "Ready to Ship".

## 5. Security & Privacy
*   **Scoping**: Employees can ONLY see data belonging to their assigned Vendor ID.
*   **Restricted Access**: PII (Phone numbers/Emails) may be masked unless they have the "Shipping" permission.
*   **Audit**: Every warehouse scan or status update is logged to the `OrderStateHistory`.

## 6. Performance Considerations
*   **Concurrency**: Handling multiple staff members updating the same order or stock level simultaneously using optimistic locking.
*   **Heavy Assets**: High-res production proofs are served via CDN to prevent server strain during warehouse operations.

## 7. Future Scalability
*   **Handheld Scanner Integration**: Mobile-optimized UI for barcode/QR code reconciliation.
*   **Multi-Location Inventory**: Managing stock across different regional warehouses.
