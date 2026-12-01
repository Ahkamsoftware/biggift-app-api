# Normal User Module - Enterprise Analysis

## 1. Module Purpose
The public-facing e-commerce storefront. Designed for high-conversion retail shopping and personalized gifting experiences.

*   **Real World Example**: A retail customer browsing BigWish for a personalized birthday gift, customizing a coffee mug with a photo and the person's name.

## 2. User Flow Diagram Explanation (Text)
1.  **Landing**: Entry via Home Page (Banners/Featured Products).
2.  **Product Discovery**: Searching, Filtering by Category/Theme, and reading Blogs/Case Studies.
3.  **Personalization**: Using the visual editor to place text/logos on customizable products.
4.  **Checkout**: standard cart flow with Razorpay integration.
5.  **Track**: Real-time status updates from payment to delivery.

## 3. UX Improvement Suggestions
*   **AR Preview**: Allow users to see the customized product in their physical space via mobile AR.
*   **Social Proof**: Display "Recently Customized By Others" to build trust.
*   **Gift-Wrapping Options**: Add a dedicated step in checkout for personalized messages and premium packaging.

## 4. Key Tech Features
*   **Client-Side Preview Engine**: Uses normalized coordinates from `BrandingAreas` to show a responsive preview of customization before server-side proofing.
*   **Guest Checkout**: Enable "Lead Capture" (Catalog Download logic) to convert guests into registered users.
*   **SEO Architecture**: Server-side rendered meta tags for every Product and Category page to improve organic search ranking.

## 5. Security & Data Protection
*   **Payment Security**: PCI-DSS compliant flow via Razorpay elements (no card data touches BigWish servers).
*   **Session Security**: Short-lived JWTs and secure HttpOnly cookies for CSRF protection.
*   **GDPR Compliance**: Right to be forgotten (Soft delete for users) and data export tools.

## 6. Performance & Search
*   **ElasticSearch/Meilisearch**: For sub-100ms search results across 10,000+ SKUs.
*   **Image Optimization**: WebP delivery via Cloudinary based on user device and network speed.

## 7. Future Scalability
*   **Loyalty Points (Public)**: Extending the Biggy Point system to retail users for repeat purchase rewards.
*   **Multi-Currency Support**: Dynamic price conversion for international shipping.
