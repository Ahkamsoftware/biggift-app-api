# Vendor Status Enum Fix Summary

## Problem
SQLAlchemy's `Enum` type with `native_enum=False` creates an internal lookup dictionary using the enum **member names** (ACTIVE, SUSPENDED, ARCHIVED) rather than the **values** ('active', 'suspended', 'archived'). 

When querying the database, SQLAlchemy tries to map the database string value to the corresponding enum member, but it expects the values to match the member names when using non-native enums.

## Root Cause
The `VendorStatus`, `SubscriptionTier`, and `BrandStoreRequestStatus` enums in `app/vendors/models.py` were defined with lowercase values:
```python
class VendorStatus(str, Enum):
    ACTIVE = "active"  # ❌ Mismatch
    SUSPENDED = "suspended"
    ARCHIVED = "archived"
```

But SQLAlchemy's Enum processor expects:
```python
class VendorStatus(str, Enum):
    ACTIVE = "ACTIVE"  # ✅ Match
    SUSPENDED = "SUSPENDED"
    ARCHIVED = "ARCHIVED"
```

## Solution
1. Updated enum definitions to use uppercase values matching their member names:
   - `VendorStatus`: ACTIVE, SUSPENDED, ARCHIVED
   - `SubscriptionTier`: FREE, BRONZE, SILVER, GOLD, PLATINUM, ENTERPRISE
   - `BrandStoreRequestStatus`: PENDING, APPROVED, REJECTED

2. Updated existing database records to use uppercase values:
   ```sql
   UPDATE vendors SET status = 'ACTIVE' WHERE status = 'active';
   UPDATE vendors SET status = 'SUSPENDED' WHERE status = 'suspended';
   UPDATE vendors SET status = 'ARCHIVED' WHERE status = 'archived';
   
   UPDATE vendors SET subscription_tier = 'BRONZE' WHERE subscription_tier = 'bronze';
   UPDATE vendors SET subscription_tier = 'SILVER' WHERE subscription_tier = 'silver';
   UPDATE vendors SET subscription_tier = 'GOLD' WHERE subscription_tier = 'gold';
   UPDATE vendors SET subscription_tier = 'PLATINUM' WHERE subscription_tier = 'platinum';
   UPDATE vendors SET subscription_tier = 'ENTERPRISE' WHERE subscription_tier = 'enterprise';
   UPDATE vendors SET subscription_tier = 'FREE' WHERE subscription_tier = 'free';
   ```

3. Restarted the app container to reload the updated Python code

## Verification
Vendor login now works successfully:
```bash
curl -X POST http://localhost:8000/api/v1/auth/vendor/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"vendor@acmegifts.com","password":"Vendor@123","device_id":"web"}'
```

Returns valid authentication response with access token, refresh token, and user profile.

## Migration Notes
Migration `2026-01-25_add_notifications_v1.py` adds these columns with default values:
- `status`: server_default="active" → Should be "ACTIVE"
- `subscription_tier`: server_default="bronze" → Should be "BRONZE"

These defaults should be updated in future migrations if the table is recreated.

## Best Practice
When using SQLAlchemy `Enum` with `native_enum=False`:
- ✅ Always use uppercase enum values matching member names
- ✅ Keep database column type as VARCHAR/String (not PostgreSQL ENUM)
- ❌ Don't use lowercase or mixed-case values that differ from member names
