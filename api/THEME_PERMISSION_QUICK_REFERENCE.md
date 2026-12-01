# 🎯 QUICK REFERENCE - Super Admin Permissions for Themes

**Date:** March 1, 2026  
**Status:** ✅ ACTIVE

---

## PERMISSION CHECK LOGIC

### **✅ Super Admin (Unrestricted Access)**

```python
# Super admin bypasses ALL permission checks
if user.is_superuser or user.user_type == UserType.SUPER_ADMIN:
    return True  # ← Allowed to do ANYTHING
```

**Who is Super Admin?**
- Users with `is_superuser = true` in database
- Users with `user_type = 'SUPER_ADMIN'`
- Typically: Founders, CTO, Platform Administrators (1-2 users)

**What Can Super Admin Do?**
- ✅ Create any theme (PLATFORM, VENDOR, CAMPAIGN)
- ✅ Upload files for ANY theme
- ✅ Edit ANY theme (even other vendors')
- ✅ Delete ANY theme
- ✅ Publish/unpublish ANY theme
- ✅ Access ALL endpoints without permission restrictions

---

### **⚠️ Other Users (Permission Required)**

```python
# Regular users must have explicit permissions
return required_permission in user_permissions
```

**Who are Other Users?**
- `ADMIN` → Platform admin (not super admin)
- `VENDOR_ADMIN` → Vendor manager
- `VENDOR_EMPLOYEE` → Vendor staff
- `NORMAL_USER` → Customer

**What Do They Need?**
- ✅ Must be assigned roles (e.g., ADMIN_ROLE, VENDOR_ADMIN_ROLE)
- ✅ Roles must have THEME permissions granted
- ✅ Specific permission checked per endpoint:
  - `THEME:CREATE` → Create themes
  - `THEME:UPLOAD_MEDIA` → Upload thumbnail/banner
  - `THEME:UPDATE` → Edit theme details
  - `THEME:PUBLISH` → Publish/unpublish
  - `THEME:READ` → View themes
  - `THEME:DELETE` → Delete drafts

---

## THEME FILE UPLOAD PERMISSIONS

### **Who Can Upload Theme Thumbnails?**

| **User Type**       | **Can Upload?** | **Logic**                                      |
|---------------------|-----------------|------------------------------------------------|
| **SUPER_ADMIN**     | ✅ Always       | Bypasses permission check (unrestricted)       |
| **ADMIN**           | ✅ If has perm  | Must have `THEME:UPLOAD_MEDIA` permission      |
| **VENDOR_ADMIN**    | ✅ If has perm  | Must have `THEME:UPLOAD_MEDIA` + own theme     |
| **VENDOR_EMPLOYEE** | ❌ No           | No theme permissions by default                |
| **NORMAL_USER**     | ❌ No           | Customers can't access admin endpoints         |

### **Upload Endpoint**

```bash
POST /api/v1/admin/themes/{theme_id}/step-2/upload-thumbnail
Permission: THEME:UPLOAD_MEDIA (bypassed for super admin)
```

---

## QUICK TEST

### **Test Super Admin Bypass**

```bash
# 1. Login as super admin
TOKEN=$(curl -s -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"superadmin@biggift.com","password":"admin123"}' \
  | jq -r '.access_token')

# 2. Create theme (no THEME:CREATE needed - super admin bypass)
THEME_ID=$(curl -s -X POST "http://localhost:8000/api/v1/admin/themes/step-1" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"theme_name":"Test","theme_description":"Test","theme_type":"PLATFORM"}' \
  | jq -r '.theme_id')

# 3. Upload file (no THEME:UPLOAD_MEDIA needed - super admin bypass)
curl -X POST "http://localhost:8000/api/v1/admin/themes/$THEME_ID/step-2/upload-thumbnail" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@test.jpg"

# ✅ Expected: 200 OK (super admin bypasses all permission checks)
```

### **Test Regular Admin (Requires Permission)**

```bash
# 1. Login as regular admin
ADMIN_TOKEN=$(curl -s -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@biggift.com","password":"admin123"}' \
  | jq -r '.access_token')

# 2. Upload file (requires THEME:UPLOAD_MEDIA permission)
curl -X POST "http://localhost:8000/api/v1/admin/themes/42/step-2/upload-thumbnail" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F "file=@test.jpg"

# ✅ If has permission: 200 OK
# ❌ If lacks permission: 403 Forbidden
```

---

## SQL QUERIES

### **Check Super Admin Status**

```sql
-- Verify user is super admin
SELECT id, email, is_superuser, user_type 
FROM users 
WHERE email = 'superadmin@biggift.com';

-- Expected:
-- is_superuser = true
-- user_type = SUPER_ADMIN
```

### **Grant Permissions to Admin Role**

```sql
-- Admin needs THEME:UPLOAD_MEDIA permission (super admin doesn't)
INSERT INTO role_permissions (role_id, permission_id, granted_at, granted_by_id)
VALUES (
    (SELECT id FROM roles WHERE code = 'ADMIN_ROLE'),
    (SELECT id FROM permissions WHERE code = 'THEME:UPLOAD_MEDIA'),
    CURRENT_TIMESTAMP,
    1
);
```

### **Check User Has Permission**

```sql
-- Check if user has THEME:UPLOAD_MEDIA (super admin doesn't need this)
SELECT 
    u.email,
    u.is_superuser,
    r.code AS role_code,
    p.code AS permission_code
FROM users u
JOIN user_roles ur ON u.id = ur.user_id
JOIN roles r ON ur.role_id = r.id
JOIN role_permissions rp ON r.id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
WHERE u.id = 5 AND p.code = 'THEME:UPLOAD_MEDIA';

-- If is_superuser = true → Query not needed (bypass)
-- If is_superuser = false → Must return row with THEME:UPLOAD_MEDIA
```

---

## CODE LOCATIONS

### **Permission Bypass Implementation**

**Line References:**

1. **PermissionResolver.resolve_user_permissions()** - [app/rbac/services.py](app/rbac/services.py#L867-L883)
   ```python
   if user.is_superuser or user.user_type == UserType.SUPER_ADMIN:
       return ["*"]  # Super admin marker
   ```

2. **PermissionResolver.check_permission()** - [app/rbac/services.py](app/rbac/services.py#L885-L908)
   ```python
   if user.is_superuser or user.user_type == UserType.SUPER_ADMIN:
       return True  # Super admin bypass
   ```

3. **require_permission() decorator** - [app/rbac/dependencies.py](app/rbac/dependencies.py#L40-L133)
   ```python
   # STEP 1: Resolve permissions (super admin gets ["*"])
   user_permissions = await PermissionResolver.resolve_user_permissions(db, user)
   
   # STEP 2: Check permission (super admin returns True)
   has_permission = PermissionResolver.check_permission(user, user_permissions, permission_code)
   ```

4. **Upload endpoint** - [app/themes/admin_step_routes.py](app/themes/admin_step_routes.py)
   ```python
   @router.post("/{theme_id}/step-2/upload-thumbnail")
   @require_permission(THEME_UPLOAD_MEDIA)  # ← Super admin bypasses this
   async def upload_theme_thumbnail(...):
       ...
   ```

---

## REMEMBER

### **✅ Super Admin Can Do ANYTHING**
- No permission checks
- No role assignments needed
- No database queries for permissions
- Full unrestricted access

### **⚠️ Other Users Need Specific Permissions**
- Must have roles assigned
- Roles must have THEME permissions granted
- Permission checked on every request
- Vendor isolation enforced (for VENDOR_ADMIN)

### **🔒 Security Notes**
- All operations audited (including super admin)
- Super admin accounts should be limited (1-2 users)
- 2FA mandatory for super admin accounts
- Review super admin activity logs regularly

---

## FILES CREATED

1. **[THEMES_FILE_UPLOAD_USER_GUIDE.md](THEMES_FILE_UPLOAD_USER_GUIDE.md)** - Complete user guide with examples
2. **[THEMES_UPLOAD_IMPLEMENTATION_SUMMARY.md](THEMES_UPLOAD_IMPLEMENTATION_SUMMARY.md)** - Technical implementation details
3. **[SUPER_ADMIN_PERMISSION_BYPASS_SPEC.md](SUPER_ADMIN_PERMISSION_BYPASS_SPEC.md)** - Permission bypass specification
4. **[THEME_PERMISSION_QUICK_REFERENCE.md](THEME_PERMISSION_QUICK_REFERENCE.md)** - This quick reference

---

**✅ Super admin permission bypass working correctly for all theme operations!**
