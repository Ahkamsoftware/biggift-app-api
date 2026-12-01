# THEMES FILE UPLOAD - USER GUIDE

**Last Updated:** March 1, 2026  
**Version:** 1.0  
**Status:** ✅ PRODUCTION READY

---

## QUICK START

### **What This Guide Covers**
- Uploading theme thumbnail images via Cloudinary
- Understanding RBAC permissions for theme management
- Complete step-by-step workflow with file upload
- API examples for all user roles

---

## RBAC PERMISSIONS

### **Theme Permission Matrix**

| **Permission**        | **Code**                | **Description**                                      | **Who Has It?**                     |
|-----------------------|-------------------------|------------------------------------------------------|-------------------------------------|
| Create Theme          | `THEME:CREATE`          | Create new themes (draft)                            | SUPER_ADMIN, ADMIN, VENDOR_ADMIN    |
| Read Theme            | `THEME:READ`            | View themes, list themes, get details                | SUPER_ADMIN, ADMIN, VENDOR_ADMIN    |
| Update Theme          | `THEME:UPDATE`          | Edit theme details, media, products                  | SUPER_ADMIN, ADMIN, VENDOR_ADMIN    |
| Delete Theme          | `THEME:DELETE`          | Delete DRAFT themes only                             | SUPER_ADMIN, ADMIN, VENDOR_ADMIN    |
| Publish Theme         | `THEME:PUBLISH`         | Publish/unpublish themes                             | SUPER_ADMIN, ADMIN, VENDOR_ADMIN    |
| Upload Media          | `THEME:UPLOAD_MEDIA`    | Upload thumbnail, banner, OG images                  | SUPER_ADMIN, ADMIN, VENDOR_ADMIN    |
| Archive Theme         | `THEME:ARCHIVE`         | Archive old themes                                   | SUPER_ADMIN, ADMIN                  |

### **Role Capabilities**

#### **SUPER_ADMIN**
- ✅ Create any theme type (PLATFORM, VENDOR, CAMPAIGN)
- ✅ Upload files for any theme
- ✅ Edit/delete any theme
- ✅ Publish any theme
- ✅ View all themes across all vendors

#### **ADMIN**
- ✅ Create any theme type (PLATFORM, VENDOR, CAMPAIGN)
- ✅ Upload files for any theme
- ✅ Edit/delete any theme
- ✅ Publish any theme
- ✅ View all themes across all vendors

#### **VENDOR_ADMIN**
- ✅ Create VENDOR themes only (auto-assigned to their vendor)
- ✅ Upload files for their own themes
- ✅ Edit/delete their own themes
- ✅ Publish their own themes
- ❌ Cannot create PLATFORM or CAMPAIGN themes
- ❌ Cannot edit other vendors' themes

#### **VENDOR_EMPLOYEE**
- ❌ No theme management permissions by default
- ℹ️ Can be granted permissions via custom roles

---

## FILE UPLOAD ENDPOINT

### **Endpoint Details**
```
POST /api/v1/admin/themes/{theme_id}/step-2/upload-thumbnail
```

### **Requirements**
- **Permission:** `THEME:UPLOAD_MEDIA`
- **Authentication:** Bearer token (SUPER_ADMIN, ADMIN, or VENDOR_ADMIN)
- **File Size:** Max 10MB
- **File Formats:** JPG, PNG, WebP, GIF
- **Image Dimensions:** Recommended 800x600px or higher

### **Cloudinary Processing**
- **Auto-resize:** 800x600px (fill crop)
- **Quality:** Auto-optimized
- **Format:** Auto-converted (WebP for modern browsers)
- **CDN:** Global delivery via Cloudinary CDN
- **Storage Location:** `biggift/themes/thumbnails/`
- **Naming:** `theme_{theme_id}_thumbnail.{ext}`
- **Overwrite:** Yes (uploading again replaces previous)

---

## STEP-BY-STEP WORKFLOW WITH FILE UPLOAD

### **Complete 3-Step Process**

#### **Step 1: Create Theme Draft**
```bash
curl -X POST "http://localhost:8000/api/v1/admin/themes/step-1" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "theme_name": "Summer Essentials 2026",
    "theme_description": "Curated collection of summer must-haves perfect for beach vacations",
    "theme_type": "PLATFORM",
    "meta_description": "Explore our best summer products",
    "key_features": [
      "UV Protection",
      "Lightweight Materials",
      "Quick Dry Fabrics"
    ],
    "is_featured": true
  }'
```

**Response:**
```json
{
  "theme_id": 42,
  "title": "Summer Essentials 2026",
  "slug": "summer-essentials-2026",
  "status": "DRAFT",
  "current_step": 1,
  "wizard_completeness": {
    "step_1": true,
    "step_2": false,
    "step_3": false
  },
  "created_at": "2026-03-01T12:00:00Z",
  "created_by_user_id": 7
}
```

#### **Step 2: Upload Thumbnail Image**

**Option A: File Upload (Recommended)**
```bash
curl -X POST "http://localhost:8000/api/v1/admin/themes/42/step-2/upload-thumbnail" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@/path/to/summer-thumbnail.jpg"
```

**Response:**
```json
{
  "theme_id": 42,
  "title": "Summer Essentials 2026",
  "thumbnail_image_url": "https://res.cloudinary.com/biggift/image/upload/v1709291234/biggift/themes/thumbnails/theme_42_thumbnail.jpg",
  "banner_image_url": null,
  "og_image_url": null,
  "status": "DRAFT",
  "current_step": 2,
  "wizard_completeness": {
    "step_1": true,
    "step_2": true,
    "step_3": false
  }
}
```

**Option B: Update with Pre-Uploaded URL**
```bash
curl -X PATCH "http://localhost:8000/api/v1/admin/themes/42/step-2" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "thumbnail_image_url": "https://cdn.example.com/summer-thumb.jpg",
    "banner_image_url": "https://cdn.example.com/summer-banner.jpg"
  }'
```

#### **Step 3: Map Products**
```bash
curl -X POST "http://localhost:8000/api/v1/admin/themes/42/step-3" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "product_ids": [101, 102, 103, 104, 105]
  }'
```

**Response:**
```json
{
  "theme_id": 42,
  "title": "Summer Essentials 2026",
  "mapped_products_count": 5,
  "products": [
    {
      "product_id": 101,
      "product_name": "Beach Towel",
      "price": 599.00,
      "stock": 50,
      "image_url": "https://res.cloudinary.com/...",
      "display_order": 0
    },
    ...
  ],
  "status": "DRAFT",
  "current_step": 3,
  "wizard_completeness": {
    "step_1": true,
    "step_2": true,
    "step_3": true
  },
  "warnings": []
}
```

#### **Step 4: Validate Before Publishing**
```bash
curl -X GET "http://localhost:8000/api/v1/admin/themes/42/validate-publish" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response:**
```json
{
  "is_valid": true,
  "theme_id": 42,
  "current_status": "DRAFT",
  "errors": [],
  "warnings": [],
  "can_publish": true,
  "validation_summary": {
    "step_1_complete": true,
    "step_2_complete": true,
    "step_3_complete": true,
    "thumbnail_present": true,
    "products_count": 5,
    "products_in_stock": 5
  }
}
```

#### **Step 5: Publish Theme**
```bash
curl -X POST "http://localhost:8000/api/v1/admin/themes/42/publish" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Summer 2026 campaign launch"
  }'
```

**Response:**
```json
{
  "theme_id": 42,
  "status": "PUBLISHED",
  "published_at": "2026-03-01T12:30:00Z",
  "validation_passed": true,
  "message": "Theme published successfully"
}
```

---

## PYTHON EXAMPLES

### **Example 1: Super Admin Creates Platform Theme**

```python
import requests
from pathlib import Path

BASE_URL = "http://localhost:8000/api/v1"
TOKEN = "your_super_admin_token_here"
headers = {"Authorization": f"Bearer {TOKEN}"}

# Step 1: Create theme draft
response1 = requests.post(
    f"{BASE_URL}/admin/themes/step-1",
    headers=headers,
    json={
        "theme_name": "Holiday Gift Guide 2026",
        "theme_description": "Perfect gifts for everyone on your list this holiday season",
        "theme_type": "PLATFORM",
        "meta_description": "Explore our holiday gift collection",
        "key_features": [
            "Free Gift Wrapping",
            "Express Shipping Available",
            "Corporate Bulk Orders"
        ],
        "is_featured": True
    }
)

theme_id = response1.json()["theme_id"]
print(f"✅ Theme created: ID {theme_id}")

# Step 2: Upload thumbnail image
image_path = Path("holiday-thumbnail.jpg")
with open(image_path, "rb") as f:
    response2 = requests.post(
        f"{BASE_URL}/admin/themes/{theme_id}/step-2/upload-thumbnail",
        headers=headers,
        files={"file": ("holiday-thumbnail.jpg", f, "image/jpeg")}
    )

print(f"✅ Thumbnail uploaded: {response2.json()['thumbnail_image_url']}")

# Step 3: Map products
response3 = requests.post(
    f"{BASE_URL}/admin/themes/{theme_id}/step-3",
    headers=headers,
    json={"product_ids": [201, 202, 203, 204, 205, 206]}
)

print(f"✅ Mapped {response3.json()['mapped_products_count']} products")

# Step 4: Validate
response4 = requests.get(
    f"{BASE_URL}/admin/themes/{theme_id}/validate-publish",
    headers=headers
)

if response4.json()["is_valid"]:
    print("✅ Validation passed")
    
    # Step 5: Publish
    response5 = requests.post(
        f"{BASE_URL}/admin/themes/{theme_id}/publish",
        headers=headers,
        json={"reason": "Holiday campaign 2026"}
    )
    
    print(f"✅ Published: {response5.json()['status']}")
else:
    print(f"❌ Validation failed: {response4.json()['errors']}")
```

### **Example 2: Vendor Admin Creates Vendor Theme**

```python
import requests

BASE_URL = "http://localhost:8000/api/v1"
VENDOR_TOKEN = "your_vendor_admin_token_here"
headers = {"Authorization": f"Bearer {VENDOR_TOKEN}"}

# Step 1: Create vendor theme (vendor_id auto-assigned)
response1 = requests.post(
    f"{BASE_URL}/admin/themes/step-1",
    headers=headers,
    json={
        "theme_name": "Premium Office Supplies",
        "theme_description": "Curated collection of premium office essentials for corporate gifting",
        "theme_type": "VENDOR",  # vendor_id automatically set
        "key_features": [
            "Corporate Branding Available",
            "Bulk Discounts",
            "Same-Day Delivery"
        ]
    }
)

theme_id = response1.json()["theme_id"]

# Step 2: Upload thumbnail
with open("office-supplies-thumb.jpg", "rb") as f:
    response2 = requests.post(
        f"{BASE_URL}/admin/themes/{theme_id}/step-2/upload-thumbnail",
        headers=headers,
        files={"file": f}
    )

print(f"Thumbnail URL: {response2.json()['thumbnail_image_url']}")

# Step 3: Map only vendor's products
response3 = requests.post(
    f"{BASE_URL}/admin/themes/{theme_id}/step-3",
    headers=headers,
    json={
        "product_ids": [301, 302, 303]  # Must be vendor's products or PUBLIC products
    }
)

# Publish
response5 = requests.post(
    f"{BASE_URL}/admin/themes/{theme_id}/publish",
    headers=headers,
    json={"reason": "Ready for B2B catalog"}
)
```

---

## FILE UPLOAD SPECIFICATIONS

### **Supported Image Formats**
- ✅ **JPEG/JPG** - Best for photos (recommended)
- ✅ **PNG** - Best for graphics with transparency
- ✅ **WebP** - Modern format, auto-converted by Cloudinary
- ✅ **GIF** - Animated images supported

### **File Size Limits**
- **Maximum:** 10MB per file
- **Recommended:** 500KB - 2MB (optimized for web)
- **Minimum:** No minimum, but avoid very small images

### **Image Dimensions**
- **Minimum:** 400x300px
- **Recommended:** 800x600px
- **Maximum:** 4000x3000px (auto-resized to 800x600px)
- **Aspect Ratio:** 4:3 recommended (will be cropped to fit)

### **Cloudinary Transformations**
```
Auto-applied transformations:
- Resize: 800x600px (fill crop, maintains aspect ratio)
- Quality: Auto-optimized (85% for JPEG, lossless for PNG)
- Format: Auto-converted (WebP for modern browsers, fallback to original)
- Compression: Smart compression to reduce file size
```

### **CDN Benefits**
- ✅ Global content delivery (low latency worldwide)
- ✅ Automatic image optimization
- ✅ Responsive image serving
- ✅ 99.9% uptime SLA
- ✅ HTTPS by default

---

## COMMON USE CASES

### **Use Case 1: Admin Creates Campaign Theme with Image Upload**

```python
import requests
from datetime import datetime, timedelta

BASE_URL = "http://localhost:8000/api/v1"
ADMIN_TOKEN = "your_admin_token"
headers = {"Authorization": f"Bearer {ADMIN_TOKEN}"}

# Create campaign theme
theme_data = {
    "theme_name": "Valentine's Day Gifts 2026",
    "theme_description": "Show your love with these perfect Valentine's Day gift ideas",
    "theme_type": "CAMPAIGN",
    "campaign_start_date": "2026-02-01T00:00:00Z",
    "campaign_end_date": "2026-02-14T23:59:59Z",
    "key_features": [
        "Romantic Gift Options",
        "Free Gift Message Cards",
        "Express Delivery"
    ]
}

response = requests.post(f"{BASE_URL}/admin/themes/step-1", headers=headers, json=theme_data)
theme_id = response.json()["theme_id"]

# Upload romantic-themed thumbnail
with open("valentines-heart-gifts.jpg", "rb") as img:
    response = requests.post(
        f"{BASE_URL}/admin/themes/{theme_id}/step-2/upload-thumbnail",
        headers=headers,
        files={"file": ("valentines.jpg", img, "image/jpeg")}
    )

# Map romantic products
product_ids = [501, 502, 503, 504, 505]  # Chocolates, flowers, etc.
response = requests.post(
    f"{BASE_URL}/admin/themes/{theme_id}/step-3",
    headers=headers,
    json={"product_ids": product_ids}
)

# Publish for campaign
response = requests.post(
    f"{BASE_URL}/admin/themes/{theme_id}/publish",
    headers=headers,
    json={"reason": "Valentine's Day 2026 campaign"}
)
print(f"✅ Campaign theme published: {response.json()['status']}")
```

### **Use Case 2: Vendor Admin Uploads Image for Vendor Theme**

```python
import requests

BASE_URL = "http://localhost:8000/api/v1"
VENDOR_TOKEN = "your_vendor_admin_token"
headers = {"Authorization": f"Bearer {VENDOR_TOKEN}"}

# Vendor creates their theme
response = requests.post(
    f"{BASE_URL}/admin/themes/step-1",
    headers=headers,
    json={
        "theme_name": "Eco-Friendly Products",
        "theme_description": "Sustainable and eco-conscious gift options",
        "theme_type": "VENDOR",  # vendor_id auto-assigned
        "key_features": ["100% Recycled", "Carbon Neutral", "Biodegradable"]
    }
)

theme_id = response.json()["theme_id"]

# Upload eco-themed image
with open("eco-products-thumbnail.png", "rb") as img:
    response = requests.post(
        f"{BASE_URL}/admin/themes/{theme_id}/step-2/upload-thumbnail",
        headers=headers,
        files={"file": img}
    )

thumbnail_url = response.json()["thumbnail_image_url"]
print(f"✅ Uploaded to Cloudinary: {thumbnail_url}")
```

### **Use Case 3: Multiple Image Formats Upload**

```python
import requests
from pathlib import Path

BASE_URL = "http://localhost:8000/api/v1"
TOKEN = "your_admin_token"
headers = {"Authorization": f"Bearer {TOKEN}"}

theme_id = 42

# Test different image formats
images = [
    ("summer-thumb.jpg", "image/jpeg"),
    ("summer-thumb.png", "image/png"),
    ("summer-thumb.webp", "image/webp")
]

for image_file, mime_type in images:
    if not Path(image_file).exists():
        continue
    
    with open(image_file, "rb") as img:
        response = requests.post(
            f"{BASE_URL}/admin/themes/{theme_id}/step-2/upload-thumbnail",
            headers=headers,
            files={"file": (image_file, img, mime_type)}
        )
    
    if response.status_code == 200:
        print(f"✅ {image_file} uploaded: {response.json()['thumbnail_image_url']}")
    else:
        print(f"❌ {image_file} failed: {response.json()}")
```

---

## ERROR HANDLING

### **Common Errors**

#### **1. Permission Denied (403)**
```json
{
  "detail": "You do not have permission to upload media for this theme"
}
```

**Cause:** User lacks `THEME:UPLOAD_MEDIA` permission  
**Solution:** Contact admin to grant permission

#### **2. Invalid File Type (400)**
```json
{
  "detail": "Invalid file type. Allowed types: image/jpeg, image/jpg, image/png, image/webp, image/gif"
}
```

**Cause:** Uploaded file is not an image  
**Solution:** Convert file to JPG/PNG/WebP

#### **3. File Too Large (400)**
```json
{
  "detail": "File too large. Maximum size: 10MB"
}
```

**Cause:** Image exceeds 10MB limit  
**Solution:** Compress image before upload

#### **4. Theme Not Found (404)**
```json
{
  "detail": "Theme not found"
}
```

**Cause:** Invalid theme_id or theme deleted  
**Solution:** Verify theme exists via GET /admin/themes/

#### **5. Cannot Edit Published Theme (400)**
```json
{
  "detail": "Cannot edit published theme. Unpublish first."
}
```

**Cause:** Trying to upload image for PUBLISHED theme  
**Solution:** Unpublish theme first:
```bash
POST /api/v1/admin/themes/{theme_id}/unpublish
```

#### **6. Cloudinary Upload Failed (500)**
```json
{
  "detail": "Failed to upload thumbnail: Connection timeout"
}
```

**Cause:** Cloudinary service unreachable or credentials invalid  
**Solution:** Check Cloudinary credentials in environment variables

---

## VALIDATION RULES

### **Thumbnail Upload Validation**

| **Check**                | **Rule**                                | **Error Code**         |
|--------------------------|-----------------------------------------|------------------------|
| File type                | Must be image/jpeg, png, webp, gif      | INVALID_FILE_TYPE      |
| File size                | Max 10MB                                | FILE_TOO_LARGE         |
| Theme exists             | Must be valid theme_id                  | THEME_NOT_FOUND        |
| Theme status             | Cannot be PUBLISHED                     | CANNOT_EDIT_PUBLISHED  |
| User permission          | Must have THEME:UPLOAD_MEDIA            | PERMISSION_DENIED      |
| Vendor isolation         | Vendor admins can only upload to own themes | PERMISSION_DENIED  |

### **Publish Validation (After Upload)**

| **Check**                | **Required For Publish?** | **Error if Missing**        |
|--------------------------|---------------------------|-----------------------------|
| Thumbnail image          | ✅ REQUIRED                | MISSING_THUMBNAIL           |
| Banner image             | ⚠️ Optional (warning)      | N/A                         |
| OG Image                 | ⚠️ Optional (warning)      | N/A                         |
| At least 1 product       | ✅ REQUIRED                | NO_PRODUCTS_MAPPED          |
| Products are PUBLISHED   | ✅ REQUIRED                | UNPUBLISHED_PRODUCTS        |
| At least 1 in stock      | ✅ REQUIRED                | NO_STOCK_AVAILABLE          |

---

## JAVASCRIPT/TYPESCRIPT EXAMPLE

### **React Component Example**

```typescript
import { useState } from 'react';
import axios from 'axios';

interface UploadThumbnailProps {
  themeId: number;
  onSuccess: (thumbnailUrl: string) => void;
}

export const ThemeThumbnailUpload: React.FC<UploadThumbnailProps> = ({
  themeId,
  onSuccess
}) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size
    if (file.size > 10 * 1024 * 1024) {
      setError('File too large. Maximum size is 10MB');
      return;
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Invalid file type. Please upload JPG, PNG, or WebP');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(
        `/api/v1/admin/themes/${themeId}/step-2/upload-thumbnail`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / (progressEvent.total || 1)
            );
            console.log(`Upload progress: ${percentCompleted}%`);
          }
        }
      );

      const thumbnailUrl = response.data.thumbnail_image_url;
      onSuccess(thumbnailUrl);
      
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="thumbnail-upload">
      <label htmlFor="thumbnail">
        Upload Theme Thumbnail (Required)
      </label>
      <input
        id="thumbnail"
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleFileUpload}
        disabled={uploading}
      />
      {uploading && <p>Uploading to Cloudinary...</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
};
```

---

## TESTING THE UPLOAD

### **Using Postman**

1. **Create Request:**
   - Method: `POST`
   - URL: `http://localhost:8000/api/v1/admin/themes/{theme_id}/step-2/upload-thumbnail`
   - Headers: `Authorization: Bearer YOUR_TOKEN`

2. **Add File:**
   - Go to "Body" tab
   - Select "form-data"
   - Add key: `file` (change type to "File")
   - Click "Select Files" and choose your image

3. **Send Request:**
   - Click "Send"
   - Check response for `thumbnail_image_url`

### **Using cURL**

```bash
# Create theme first
THEME_ID=$(curl -s -X POST "http://localhost:8000/api/v1/admin/themes/step-1" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"theme_name":"Test Theme","theme_description":"Testing image upload workflow","theme_type":"PLATFORM"}' \
  | jq -r '.theme_id')

echo "Created theme: $THEME_ID"

# Upload image
curl -X POST "http://localhost:8000/api/v1/admin/themes/$THEME_ID/step-2/upload-thumbnail" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@./test-thumbnail.jpg" \
  | jq '.thumbnail_image_url'
```

### **Using Python Requests**

```python
import requests

BASE_URL = "http://localhost:8000/api/v1"
TOKEN = "your_token_here"
headers = {"Authorization": f"Bearer {TOKEN}"}

# Create theme
response = requests.post(
    f"{BASE_URL}/admin/themes/step-1",
    headers=headers,
    json={
        "theme_name": "Test Theme",
        "theme_description": "Testing file upload",
        "theme_type": "PLATFORM"
    }
)
theme_id = response.json()["theme_id"]

# Upload file
with open("test-image.jpg", "rb") as f:
    files = {"file": ("test-image.jpg", f, "image/jpeg")}
    response = requests.post(
        f"{BASE_URL}/admin/themes/{theme_id}/step-2/upload-thumbnail",
        headers=headers,
        files=files
    )

print(response.json())
```

---

## PERMISSION SETUP GUIDE

### **For Database Administrators**

#### **1. Create Theme Permissions in Database**
```sql
-- Insert theme permissions
INSERT INTO permissions (code, module, action, description, is_active, version, created_at)
VALUES 
  ('THEME:CREATE', 'THEME', 'CREATE', 'Create new themes', true, 1, CURRENT_TIMESTAMP),
  ('THEME:READ', 'THEME', 'READ', 'View themes and details', true, 1, CURRENT_TIMESTAMP),
  ('THEME:UPDATE', 'THEME', 'UPDATE', 'Edit theme details', true, 1, CURRENT_TIMESTAMP),
  ('THEME:DELETE', 'THEME', 'DELETE', 'Delete draft themes', true, 1, CURRENT_TIMESTAMP),
  ('THEME:PUBLISH', 'THEME', 'PUBLISH', 'Publish/unpublish themes', true, 1, CURRENT_TIMESTAMP),
  ('THEME:ARCHIVE', 'THEME', 'ARCHIVE', 'Archive old themes', true, 1, CURRENT_TIMESTAMP),
  ('THEME:UPLOAD_MEDIA', 'THEME', 'UPLOAD_MEDIA', 'Upload theme images', true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (code) DO NOTHING;
```

#### **2. Assign Permissions to Roles**

**For SUPER_ADMIN and ADMIN roles:**
```sql
-- Get role IDs
SELECT id, code FROM roles WHERE code IN ('SUPER_ADMIN', 'ADMIN');

-- Get permission IDs
SELECT id, code FROM permissions WHERE module = 'THEME';

-- Assign all theme permissions to SUPER_ADMIN
INSERT INTO role_permissions (role_id, permission_id, granted_at, granted_by_id)
SELECT 
    (SELECT id FROM roles WHERE code = 'SUPER_ADMIN'),
    p.id,
    CURRENT_TIMESTAMP,
    1  -- System user ID
FROM permissions p
WHERE p.module = 'THEME'
ON CONFLICT DO NOTHING;

-- Assign all theme permissions to ADMIN
INSERT INTO role_permissions (role_id, permission_id, granted_at, granted_by_id)
SELECT 
    (SELECT id FROM roles WHERE code = 'ADMIN'),
    p.id,
    CURRENT_TIMESTAMP,
    1
FROM permissions p
WHERE p.module = 'THEME'
ON CONFLICT DO NOTHING;
```

**For VENDOR_ADMIN role:**
```sql
-- Assign theme permissions to VENDOR_ADMIN (excluding THEME:ARCHIVE)
INSERT INTO role_permissions (role_id, permission_id, granted_at, granted_by_id)
SELECT 
    (SELECT id FROM roles WHERE code = 'VENDOR_ADMIN'),
    p.id,
    CURRENT_TIMESTAMP,
    1
FROM permissions p
WHERE p.module = 'THEME' AND p.code != 'THEME:ARCHIVE'
ON CONFLICT DO NOTHING;
```

#### **3. Verify Permissions**
```sql
-- Check which roles have theme permissions
SELECT 
    r.code AS role_code,
    r.name AS role_name,
    p.code AS permission_code,
    p.description
FROM roles r
JOIN role_permissions rp ON r.id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
WHERE p.module = 'THEME'
ORDER BY r.code, p.code;
```

---

## TROUBLESHOOTING

### **Problem: "THEME:UPLOAD_MEDIA permission not found"**

**Diagnosis:**
```bash
curl -X GET "http://localhost:8000/api/v1/rbac/permissions?module=THEME" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

**Solution:**
1. Run SQL to insert theme permissions (see Permission Setup Guide above)
2. Restart FastAPI server: `docker-compose restart app`
3. Verify permissions exist: Check `/api/v1/rbac/permissions`

### **Problem: "Vendor admin cannot upload image"**

**Diagnosis:**
- Check if vendor_id matches theme.vendor_id
- Verify user has VENDOR_ADMIN role
- Check role has THEME:UPLOAD_MEDIA permission

**Solution:**
```sql
-- Check user's roles
SELECT u.id, u.email, r.code 
FROM users u
JOIN user_roles ur ON u.id = ur.user_id
JOIN roles r ON ur.role_id = r.id
WHERE u.id = YOUR_USER_ID;

-- Check if role has upload permission
SELECT r.code, p.code 
FROM roles r
JOIN role_permissions rp ON r.id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
WHERE r.code = 'VENDOR_ADMIN' AND p.code = 'THEME:UPLOAD_MEDIA';
```

### **Problem: "File upload returns 413 Payload Too Large"**

**Cause:** Nginx/reverse proxy limiting request body size

**Solution:**
```nginx
# In nginx.conf
client_max_body_size 10M;
```

### **Problem: "Cloudinary upload timeout"**

**Cause:** Slow internet or large file

**Solution:**
1. Compress image before upload
2. Increase timeout in client code:
```python
requests.post(..., timeout=60)  # 60 seconds
```

---

## SWAGGER UI TESTING

### **Access Swagger Documentation**
```
http://localhost:8000/docs
```

### **Steps to Test Upload:**
1. Navigate to **"ADMIN - THEMES"** section
2. Find `POST /api/v1/admin/themes/{theme_id}/step-2/upload-thumbnail`
3. Click "Try it out"
4. Enter theme_id (e.g., 42)
5. Click "Choose File" and select image
6. Click "Execute"
7. Check response for `thumbnail_image_url`

---

## BEST PRACTICES

### **Image Optimization Tips**
- ✅ **Use JPG** for photographs (smaller file size)
- ✅ **Use PNG** for graphics with text or transparency
- ✅ **Compress before upload** - Aim for 500KB - 1MB
- ✅ **Use 4:3 aspect ratio** - Prevents excessive cropping
- ✅ **Test on different devices** - Preview thumbnail on mobile

### **Security Best Practices**
- ✅ **Never commit tokens** - Use environment variables
- ✅ **Validate file types** - Server performs validation
- ✅ **Check file size** - Client-side validation improves UX
- ✅ **Use HTTPS** - Always use secure connections in production

### **Workflow Best Practices**
- ✅ **Save drafts frequently** - Use step-by-step approach
- ✅ **Validate before publish** - Use `/validate-publish` endpoint
- ✅ **Use descriptive filenames** - e.g., `summer-2026-thumb.jpg`
- ✅ **Keep originals** - Don't delete source images

---

## API ENDPOINT SUMMARY

| **Endpoint**                                               | **Method** | **Permission**       | **Description**                    |
|------------------------------------------------------------|------------|----------------------|------------------------------------|
| `/admin/themes/step-1`                                     | POST       | THEME:CREATE         | Create theme draft                 |
| `/admin/themes/{id}/step-2/upload-thumbnail`               | POST       | THEME:UPLOAD_MEDIA   | Upload thumbnail file              |
| `/admin/themes/{id}/step-2`                                | PATCH      | THEME:UPDATE         | Update with pre-uploaded URLs      |
| `/admin/themes/{id}/step-3`                                | POST       | THEME:UPDATE         | Map products                       |
| `/admin/themes/{id}/progress`                              | GET        | THEME:READ           | Get wizard progress                |
| `/admin/themes/{id}/validate-publish`                      | GET        | THEME:READ           | Validate readiness                 |
| `/admin/themes/{id}/publish`                               | POST       | THEME:PUBLISH        | Publish theme                      |
| `/admin/themes/{id}/unpublish`                             | POST       | THEME:PUBLISH        | Unpublish for editing              |
| `/admin/themes/{id}`                                       | GET        | THEME:READ           | Get theme details                  |
| `/admin/themes/{id}`                                       | DELETE     | THEME:DELETE         | Delete draft theme                 |
| `/admin/themes/`                                           | GET        | THEME:READ           | List all themes (admin)            |

---

## CLOUDINARY CONFIGURATION

### **Environment Variables Required**
```bash
# In .env or docker-compose.yml
CLOUD_NAME=your_cloudinary_cloud_name
API_KEY=your_cloudinary_api_key
API_SECRET=your_cloudinary_api_secret
```

### **Verify Cloudinary Connection**
```bash
curl -X GET "http://localhost:8000/health" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-03-01T12:00:00Z",
  "services": {
    "database": {"status": "healthy"},
    "cloudinary": {"status": "healthy"},
    "cache": {"status": "healthy"}
  }
}
```

---

## PERFORMANCE CONSIDERATIONS

### **Upload Speed**
- **Expected Time:** 2-5 seconds for 1-2MB image
- **Network Dependent:** Slower on slow connections
- **CDN Propagation:** Immediate (no cache warmup needed)

### **Concurrent Uploads**
- ✅ Safe to upload multiple themes simultaneously
- ✅ Cloudinary handles parallel uploads
- ⚠️ Rate limit: 10 uploads per minute (configured in route)

### **Storage Quotas**
- **Cloudinary Free:** 25GB storage, 25GB bandwidth/month
- **Cloudinary Pro:** 100GB+ storage, unlimited transformations
- **Current Usage:** Check Cloudinary dashboard

---

## FREQUENTLY ASKED QUESTIONS

### **Q: Can I upload banner and OG images too?**
A: Currently, only thumbnail has a dedicated file upload endpoint. For banner/OG images:
- Option 1: Upload to your own CDN, then use PATCH `/step-2` with URLs
- Option 2: Feature request for banner/OG upload endpoints

### **Q: What happens to old thumbnail when I upload new one?**
A: Cloudinary overwrites the previous image (same public_id). Old URL becomes invalid.

### **Q: Can I upload multiple thumbnails and choose later?**
A: No, each theme has one thumbnail. Uploading replaces the previous one immediately.

### **Q: Does uploading thumbnail complete Step 2 automatically?**
A: Yes, when thumbnail is uploaded, `wizard_completeness["step_2"]` is set to `true`.

### **Q: Can VENDOR_EMPLOYEE upload files?**
A: Not by default. Admin must explicitly grant `THEME:UPLOAD_MEDIA` permission via custom role.

### **Q: What if Cloudinary quota is exceeded?**
A: Upload will fail with 500 error. Upgrade Cloudinary plan or clean up old images.

### **Q: Can I delete uploaded images?**
A: Images are deleted when theme is deleted. No manual delete endpoint currently (feature request).

### **Q: Are thumbnails cached?**
A: Yes, Cloudinary CDN caches images globally. Changes may take 1-5 minutes to propagate.

---

## RELATED DOCUMENTATION

- **Architecture:** [THEMES_ARCHITECTURE_DESIGN.md](../THEMES_ARCHITECTURE_DESIGN.md)
- **Implementation:** [THEMES_IMPLEMENTATION_SUMMARY.md](THEMES_IMPLEMENTATION_SUMMARY.md)
- **API Reference:** http://localhost:8000/docs (Swagger UI)
- **Cloudinary Docs:** https://cloudinary.com/documentation

---

## SUPPORT

### **Issues with File Upload?**
1. Check Cloudinary credentials in `.env`
2. Verify theme exists and is in DRAFT status
3. Test with small image first (< 1MB)
4. Check server logs: `docker-compose logs app`

### **Permission Issues?**
1. Verify your token: `jwt.io` (decode token)
2. Check assigned roles via `/api/v1/users/me/profile`
3. Contact admin to grant `THEME:UPLOAD_MEDIA` permission

### **Need Help?**
- Contact backend team
- Check `/health` endpoint for service status
- Review application logs

---

**✅ Theme file upload is ready for production use with full RBAC support!**
