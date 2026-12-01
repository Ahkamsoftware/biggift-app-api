# Missing Data Model Fields - Tech Audit Report

## 1. Vendor / Brand Store Entity
*   **Frontend Field**: `industry`
*   **Backend Missing Field**: `industry`
*   **Data Type Suggestion**: `String` (or Enum for fixed sectors like Tech, Healthcare, etc.)

*   **Frontend Field**: `employeeCount` (Target/Planned)
*   **Backend Missing Field**: `estimated_employee_count`
*   **Data Type Suggestion**: `Integer`

*   **Frontend Field**: `contactPersons` (Multiple nested)
*   **Backend Missing Field**: `contact_points` (Currently only one admin is mapped)
*   **Data Type Suggestion**: `JSONB` or separate `VendorContact` table.

## 2. Lead / Inquiry Entity
*   **Frontend Field**: `priority`
*   **Backend Missing Field**: `priority_score`
*   **Data Type Suggestion**: `Enum (LOW, MEDIUM, HIGH)`

*   **Frontend Field**: `desc` (Detailed request description)
*   **Backend Missing Field**: `requirements_raw`
*   **Data Type Suggestion**: `Text`

## 3. Blog / Post Entity
*   **Frontend Field**: `engagement.views` / `engagement.likes`
*   **Backend Missing Field**: `view_count`, `like_count`
*   **Data Type Suggestion**: `Integer` (with counters in Redis)

*   **Frontend Field**: `author.avatar`
*   **Backend Missing Field**: `author_avatar_url`
*   **Data Type Suggestion**: `String` (URL from Cloudinary)

## 4. Wallet Ledger Entry
*   **Frontend Field**: `refId` (Reference ID for transaction tracking)
*   **Backend Missing Field**: `external_reference_id`
*   **Data Type Suggestion**: `String` (Unique)

## 5. Product Specs
*   **Frontend Field**: `price_logic` (Pricing rule per branding area)
*   **Backend Missing Field**: `branding_area_pricing`
*   **Data Type Suggestion**: `JSONB` (mapping complex rules like `{ "setup_fee": 500, "per_unit": 20 }`)
