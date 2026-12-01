# **THEMES MODULE - ENTERPRISE ARCHITECTURE DESIGN**
## Multi-Step Theme Creation for Multi-Tenant FastAPI SaaS

**Document Version:** 1.0  
**Date:** March 1, 2026  
**Architect:** Principal SaaS Product Architect  
**Target System:** BigGift Multi-Tenant Ecommerce Platform

---

## **EXECUTIVE SUMMARY**

The Themes module implements a **curated product collection system** with a **3-step admin creation workflow**, following the proven multi-step product stepper pattern. Themes are catalog entities that group products for merchandising, campaigns, and vendor-specific bundles.

### **Key Design Principles**

✅ **Draft-First Workflow** - All themes start as DRAFT, incremental saves allowed  
✅ **Role-Based Access Control** - SUPER_ADMIN and ADMIN manage all themes, VENDOR_ADMIN manages vendor themes only  
✅ **Multi-Tenant Isolation** - Vendor themes are scoped to vendor_id  
✅ **State Machine Driven** - Explicit state transitions with validation and audit trail  
✅ **Separation of Concerns** - Routes → Service → Repository → Database  
✅ **Publish Validation** - Comprehensive pre-publish checks prevent incomplete themes  
✅ **Zero Business Logic in Routes** - All logic delegated to services  

### **Core Capabilities**

- **3-Step Theme Creation:** Basic Details → Media → Product Mapping
- **Smart Product Mapping:** Only PUBLIC products allowed in themes
- **Version Control:** Track theme changes over time
- **Price Aggregation:** Theme price = sum of mapped product prices
- **Stock Awareness:** Check availability across all theme products
- **SEO Optimization:** Meta tags, slugs, OG tags
- **Audit Trail:** Full history of state changes

---

## **1. DATA MODEL DESIGN**

### **1.1 Enhanced Theme Model**

```python
class Theme(Base):
    """
    Theme: Curated product collection (catalog entity).
    
    Ownership Types:
    - PLATFORM: Admin-created, visible to all brands
    - VENDOR: Vendor-specific, tenant-isolated
    - CAMPAIGN: Time-bound marketing themes
    """
    
    # Primary Key
    id: int
    
    # Ownership & Tenancy
    theme_type: ThemeType  # PLATFORM | VENDOR | CAMPAIGN
    vendor_id: Optional[int]  # NULL for PLATFORM/CAMPAIGN
    created_by_user_id: int
    
    # Core Fields (Step 1)
    title: str  # Required for publish
    description: str  # Required for publish
    slug: str  # Auto-generated, unique
    key_features: List[str]  # JSON array
    
    # SEO Fields (Step 1)
    meta_description: Optional[str]
    meta_keywords: Optional[str]
    og_image_url: Optional[str]
    og_title: Optional[str]
    og_description: Optional[str]
    canonical_url: Optional[str]
    
    # Media Fields (Step 2)
    thumbnail_image_url: Optional[str]  # Required for publish
    banner_image_url: Optional[str]
    
    # Product Mapping (Step 3)
    selection_mode: ProductSelectionMode  # MANUAL | CATEGORY_BASED | HYBRID
    category_id: Optional[int]
    subcategory_id: Optional[int]
    
    # Lifecycle
    status: ThemeStatus  # DRAFT | REVIEW | PUBLISHED | UNPUBLISHED | ARCHIVED
    visibility: ThemeVisibility  # PUBLIC | VENDOR_ONLY | CAMPAIGN_ONLY
    
    # Campaign Support
    campaign_start_date: Optional[datetime]
    campaign_end_date: Optional[datetime]
    
    # Display
    display_order: int = 0
    is_featured: bool = False
    
    # Versioning
    version: int = 1
    parent_theme_id: Optional[int]
    
    # **NEW: Wizard Tracking**
    wizard_completeness: JSON = {
        "step_1": False,  # Basic details
        "step_2": False,  # Media
        "step_3": False,  # Product mapping
    }
    
    # Timestamps
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime]
```

### **1.2 Theme-Product Mapping Table**

```python
class ThemeProduct(Base):
    """
    Many-to-many mapping: Theme ↔ Product
    
    Rules:
    - One product can appear in multiple themes
    - One product appears at most ONCE per theme
    - Only PUBLISHED products allowed (enforced at validation)
    - Products reference by ID (no data duplication)
    """
    
    id: int
    theme_id: int → FK(themes.id, CASCADE)
    product_id: int → FK(products.id, CASCADE)
    
    display_order: int = 0
    is_excluded: bool = False  # For HYBRID mode
    
    added_by_user_id: int
    added_at: datetime
    
    UNIQUE(theme_id, product_id)  # Prevent duplicates
```

### **1.3 Theme State History (Audit Trail)**

```python
class ThemeStateHistory(Base):
    """
    Immutable audit log of theme lifecycle changes.
    """
    
    id: int
    theme_id: int
    
    from_status: Optional[ThemeStatus]  # NULL on creation
    to_status: ThemeStatus
    
    changed_by_user_id: int
    reason: Optional[str]
    audit_metadata: JSON
    
    created_at: datetime
```

---

## **2. THREE-STEP WORKFLOW DESIGN**

### **STEP 1: BASIC DETAILS**

**Endpoint:** `POST /api/v1/admin/themes/step-1`

**Purpose:** Create theme draft with essential metadata

**Fields:**
- `theme_name` (required, 3-200 chars)
- `theme_description` (required, 10+ chars)
- `meta_description` (optional, SEO)
- `meta_keywords` (optional, SEO)
- `key_features` (optional, string array)
- `theme_type` (PLATFORM | VENDOR | CAMPAIGN)
- `is_featured` (boolean, default: false)

**Business Logic:**
1. Validate user permission (SUPER_ADMIN or ADMIN for PLATFORM/CAMPAIGN, VENDOR_ADMIN for VENDOR)
2. Auto-generate unique slug from theme_name
3. Create theme with status = DRAFT
4. Set wizard_completeness["step_1"] = True
5. If VENDOR_ADMIN, automatically set vendor_id from user.profile.vendor_id

**Response:**
```json
{
  "theme_id": 12,
  "title": "Summer Essentials",
  "slug": "summer-essentials",
  "status": "DRAFT",
  "current_step": 1,
  "wizard_completeness": {
    "step_1": true,
    "step_2": false,
    "step_3": false
  },
  "created_at": "2026-03-01T10:00:00Z"
}
```

---

### **STEP 2: MEDIA UPLOAD**

**Endpoint:** `PATCH /api/v1/admin/themes/{theme_id}/step-2`

**Purpose:** Upload theme images for display

**Fields:**
- `thumbnail_image_url` (required for publish, max 500 chars)
- `banner_image_url` (optional)
- `og_image_url` (optional, OpenGraph image)

**Business Logic:**
1. Fetch theme by ID
2. Validate ownership (only creator or ADMIN can edit)
3. Validate theme is still DRAFT
4. Update image URLs
5. Set wizard_completeness["step_2"] = True
6. Allow partial save (draft mode)

**Response:**
```json
{
  "theme_id": 12,
  "thumbnail_image_url": "uploads/themes/summer-banner.jpg",
  "banner_image_url": "uploads/themes/summer-hero.jpg",
  "status": "DRAFT",
  "current_step": 2,
  "wizard_completeness": {
    "step_1": true,
    "step_2": true,
    "step_3": false
  }
}
```

**Draft Mode:** Theme can be saved without images, but cannot be published.

---

### **STEP 3: MAP PRODUCTS**

**Endpoint:** `POST /api/v1/admin/themes/{theme_id}/step-3`

**Purpose:** Associate products with theme

**Fields:**
- `product_ids` (array of integers, min 1 for publish)

**Validation Rules:**
1. ✅ Products must exist
2. ✅ Products must have status = PUBLISHED
3. ✅ No duplicate product IDs
4. ✅ For VENDOR themes: Products must belong to same vendor OR be PUBLIC global products
5. ✅ Minimum 1 product required for publish (but can save with 0 in draft)

**Business Logic:**
1. Fetch theme by ID
2. Validate ownership
3. Validate each product:
   - Exists in database
   - Status = PUBLISHED
   - Tenant isolation (VENDOR themes)
4. Delete existing ThemeProduct mappings for this theme
5. Create new ThemeProduct records with display_order
6. Set wizard_completeness["step_3"] = True

**Response:**
```json
{
  "theme_id": 12,
  "mapped_products_count": 3,
  "products": [
    {
      "product_id": 23,
      "product_name": "Beach Towel",
      "sku": "SKU-001",
      "price": 599.00,
      "display_order": 0
    },
    {
      "product_id": 45,
      "product_name": "Sunglasses",
      "sku": "SKU-002",
      "price": 1299.00,
      "display_order": 1
    }
  ],
  "status": "DRAFT",
  "current_step": 3,
  "wizard_completeness": {
    "step_1": true,
    "step_2": true,
    "step_3": true
  }
}
```

---

## **3. PUBLISH VALIDATION STRATEGY**

### **3.1 Pre-Publish Validation Endpoint**

**Endpoint:** `GET /api/v1/admin/themes/{theme_id}/validate-publish`

**Purpose:** Check if theme is ready to publish without changing state

**Validation Checklist:**

```yaml
Step 1 Validations:
  - theme_name: Present and 3-200 chars
  - theme_description: Present and 10+ chars
  - slug: Present and unique

Step 2 Validations:
  - thumbnail_image_url: Present (required)
  - banner_image_url: Optional but recommended

Step 3 Validations:
  - mapped_products_count: >= 1 (required)
  - all_products_published: True (no DRAFT products)
  - stock_availability: At least 1 product in stock

Campaign Themes:
  - campaign_start_date: Present
  - campaign_end_date: Present and > start_date

Vendor Themes:
  - vendor_id: Present and valid
  - vendor.status: ACTIVE
```

**Response (Valid):**
```json
{
  "is_valid": true,
  "theme_id": 12,
  "status": "DRAFT",
  "errors": [],
  "warnings": [
    "Banner image not set - recommended for better UX"
  ],
  "can_publish": true
}
```

**Response (Invalid):**
```json
{
  "is_valid": false,
  "theme_id": 12,
  "status": "DRAFT",
  "errors": [
    {
      "field": "thumbnail_image_url",
      "message": "Thumbnail image is required for publishing",
      "code": "MISSING_THUMBNAIL"
    },
    {
      "field": "products",
      "message": "At least 1 product must be mapped",
      "code": "NO_PRODUCTS_MAPPED"
    }
  ],
  "warnings": [],
  "can_publish": false
}
```

### **3.2 Publish Endpoint**

**Endpoint:** `POST /api/v1/admin/themes/{theme_id}/publish`

**Business Logic:**
1. Run validation (same as validate-publish endpoint)
2. If validation fails, return 400 with error details
3. If valid:
   - Update status: DRAFT → PUBLISHED
   - Set published_at = now()
   - Create ThemeStateHistory record
   - Run post-publish hooks (cache invalidation, indexing)

**Response:**
```json
{
  "theme_id": 12,
  "status": "PUBLISHED",
  "published_at": "2026-03-01T10:30:00Z",
  "validation_passed": true,
  "published_by_user_id": 1
}
```

---

## **4. SERVICE LAYER ARCHITECTURE**

### **4.1 ThemeService (Business Logic)**

**Responsibilities:**
- Coordinate multi-step theme creation
- Apply business rules
- Handle draft saves
- Orchestrate validators and repositories

```python
class ThemeService:
    """
    Core business logic for theme management.
    Delegates to specialized services.
    """
    
    def __init__(self, db: AsyncSession):
        self.db = db
        self.visibility_service = ThemeVisibilityService()
        self.pricing_service = ThemePricingService()
        self.product_mapping_service = ThemeProductMappingService()
        self.publish_validator = ThemePublishValidator()
    
    async def create_theme_step1(
        self,
        data: Step1ThemeCreate,
        current_user: User
    ) -> Theme:
        """Create theme draft with basic details."""
        
    async def update_theme_step2(
        self,
        theme_id: int,
        data: Step2ThemeUpdate,
        current_user: User
    ) -> Theme:
        """Update theme media."""
        
    async def update_theme_step3(
        self,
        theme_id: int,
        product_ids: List[int],
        current_user: User
    ) -> Theme:
        """Map products to theme."""
        
    async def publish_theme(
        self,
        theme_id: int,
        current_user: User
    ) -> Theme:
        """Publish theme after validation."""
```

### **4.2 ThemePublishValidator**

**Responsibilities:**
- Pre-publish validation checks
- Return structured error/warning list
- No side effects (read-only)

```python
class ThemePublishValidator:
    """
    Validates theme readiness for publishing.
    """
    
    @staticmethod
    async def validate_theme(
        db: AsyncSession,
        theme: Theme
    ) -> PublishValidationResult:
        """
        Comprehensive validation returning structured errors.
        
        Checks:
        - Step 1: Basic details present
        - Step 2: Thumbnail image present
        - Step 3: At least 1 product mapped
        - Products: All mapped products are PUBLISHED
        - Stock: At least 1 product has stock > 0
        - Campaign: Valid date range if campaign theme
        """
        errors = []
        warnings = []
        
        # Step 1 validation
        if not theme.title or len(theme.title.strip()) < 3:
            errors.append(ValidationError(
                field="title",
                message="Theme title required (3-200 chars)",
                code="MISSING_TITLE"
            ))
        
        # Step 2 validation
        if not theme.thumbnail_image_url:
            errors.append(ValidationError(
                field="thumbnail_image_url",
                message="Thumbnail image required for publishing",
                code="MISSING_THUMBNAIL"
            ))
        
        # Step 3 validation
        if len(theme.theme_products) == 0:
            errors.append(ValidationError(
                field="products",
                message="At least 1 product must be mapped",
                code="NO_PRODUCTS_MAPPED"
            ))
        
        return PublishValidationResult(
            is_valid=len(errors) == 0,
            errors=errors,
            warnings=warnings
        )
```

### **4.3 ThemeProductMappingService**

**Responsibilities:**
- Validate product eligibility
- Handle product addition/removal
- Maintain display order
- Prevent DRAFT product mapping

```python
class ThemeProductMappingService:
    """
    Manages product-to-theme associations with validation.
    """
    
    async def map_products_to_theme(
        self,
        db: AsyncSession,
        theme: Theme,
        product_ids: List[int],
        current_user: User
    ) -> List[ThemeProduct]:
        """
        Map products to theme with validation.
        
        Rules:
        - Products must be PUBLISHED
        - No duplicates
        - Vendor themes: Products must be vendor's OR PUBLIC global
        - Remove existing mappings, create fresh
        """
        
    async def validate_products_for_theme(
        self,
        db: AsyncSession,
        theme: Theme,
        product_ids: List[int]
    ) -> ValidatorResult:
        """
        Validate products can be added to theme.
        
        Returns structured errors for invalid products.
        """
```

---

## **5. API ENDPOINT SPECIFICATION**

### **5.1 Step 1: Basic Details**

```http
POST /api/v1/admin/themes/step-1
Authorization: Bearer <admin_token>
Content-Type: application/json

Request Body:
{
  "theme_name": "Summer Essentials",
  "theme_description": "Hand-picked summer products for comfort and style",
  "meta_description": "Explore our best summer collection with lightweight fabrics",
  "key_features": [
    "Lightweight fabrics",
    "Breathable material",
    "Seasonal offers"
  ],
  "theme_type": "PLATFORM",
  "is_featured": false
}

Response (201 Created):
{
  "theme_id": 12,
  "title": "Summer Essentials",
  "slug": "summer-essentials",
  "status": "DRAFT",
  "current_step": 1,
  "wizard_completeness": {
    "step_1": true,
    "step_2": false,
    "step_3": false
  },
  "created_by_user_id": 1,
  "created_at": "2026-03-01T10:00:00Z"
}

Error Cases:
- 403: User not authorized (VENDOR_ADMIN trying to create PLATFORM theme)
- 400: Slug already exists
- 400: Invalid theme_name (too short/long)
```

### **5.2 Step 2: Media Upload**

```http
PATCH /api/v1/admin/themes/{theme_id}/step-2
Authorization: Bearer <admin_token>
Content-Type: application/json

Request Body:
{
  "thumbnail_image_url": "uploads/themes/summer-thumbnail.jpg",
  "banner_image_url": "uploads/themes/summer-banner.jpg",
  "og_image_url": "uploads/themes/summer-og.jpg"
}

Response (200 OK):
{
  "theme_id": 12,
  "thumbnail_image_url": "uploads/themes/summer-thumbnail.jpg",
  "banner_image_url": "uploads/themes/summer-banner.jpg",
  "status": "DRAFT",
  "current_step": 2,
  "wizard_completeness": {
    "step_1": true,
    "step_2": true,
    "step_3": false
  }
}

Error Cases:
- 404: Theme not found
- 403: User doesn't own this theme
- 400: Theme already published (immutable)
```

**Note:** Image upload can be handled via separate file upload endpoint or CDN. Step 2 accepts URLs.

### **5.3 Step 3: Product Mapping**

```http
POST /api/v1/admin/themes/{theme_id}/step-3
Authorization: Bearer <admin_token>
Content-Type: application/json

Request Body:
{
  "product_ids": [23, 45, 51]
}

Response (200 OK):
{
  "theme_id": 12,
  "mapped_products_count": 3,
  "products": [
    {
      "product_id": 23,
      "product_name": "Beach Towel",
      "sku": "SKU-BT-001",
      "base_price": 599.00,
      "stock": 45,
      "status": "PUBLISHED",
      "display_order": 0
    },
    {
      "product_id": 45,
      "product_name": "Sunglasses",
      "sku": "SKU-SG-002",
      "base_price": 1299.00,
      "stock": 120,
      "status": "PUBLISHED",
      "display_order": 1
    },
    {
      "product_id": 51,
      "product_name": "Sun Hat",
      "sku": "SKU-SH-003",
      "base_price": 799.00,
      "stock": 0,
      "status": "PUBLISHED",
      "display_order": 2
    }
  ],
  "status": "DRAFT",
  "current_step": 3,
  "wizard_completeness": {
    "step_1": true,
    "step_2": true,
    "step_3": true
  },
  "warnings": [
    "Product 'Sun Hat' has 0 stock - will be unavailable for purchase"
  ]
}

Error Cases:
- 404: Theme not found
- 400: Product ID 46 not found
- 400: Product ID 47 is DRAFT (only PUBLISHED products allowed)
- 400: Duplicate product IDs: [23, 23]
- 403: User doesn't have permission to edit this theme
```

---

## **6. PUBLISH WORKFLOW**

### **6.1 Validation Endpoint**

```http
GET /api/v1/admin/themes/{theme_id}/validate-publish
Authorization: Bearer <admin_token>

Response (Valid):
{
  "is_valid": true,
  "theme_id": 12,
  "current_status": "DRAFT",
  "errors": [],
  "warnings": [
    "Product 'Sun Hat' has 0 stock"
  ],
  "can_publish": true,
  "validation_summary": {
    "step_1_complete": true,
    "step_2_complete": true,
    "step_3_complete": true,
    "products_count": 3,
    "products_in_stock": 2
  }
}

Response (Invalid):
{
  "is_valid": false,
  "theme_id": 12,
  "current_status": "DRAFT",
  "errors": [
    {
      "field": "thumbnail_image_url",
      "message": "Thumbnail image is required for publishing",
      "code": "MISSING_THUMBNAIL"
    },
    {
      "field": "products",
      "message": "At least 1 product must be mapped",
      "code": "NO_PRODUCTS_MAPPED"
    }
  ],
  "warnings": [],
  "can_publish": false,
  "validation_summary": {
    "step_1_complete": true,
    "step_2_complete": false,
    "step_3_complete": false,
    "products_count": 0,
    "products_in_stock": 0
  }
}
```

### **6.2 Publish Endpoint**

```http
POST /api/v1/admin/themes/{theme_id}/publish
Authorization: Bearer <admin_token>
Content-Type: application/json

Request Body:
{
  "reason": "Ready for summer campaign launch"
}

Response (200 OK):
{
  "theme_id": 12,
  "status": "PUBLISHED",
  "published_at": "2026-03-01T12:00:00Z",
  "published_by_user_id": 1,
  "validation_passed": true,
  "message": "Theme published successfully"
}

Error (400 Bad Request):
{
  "detail": {
    "message": "Theme validation failed",
    "errors": [
      {
        "field": "thumbnail_image_url",
        "message": "Thumbnail image is required",
        "code": "MISSING_THUMBNAIL"
      }
    ]
  }
}
```

---

## **7. END-USER WIREFRAMES**

### **7.1 Customer Homepage - Theme Section**

```
═══════════════════════════════════════════════════════════════════
                         FEATURED THEMES
═══════════════════════════════════════════════════════════════════

┌─────────────────────────┐  ┌─────────────────────────┐  ┌──────────────────────┐
│  [THEME THUMBNAIL IMG]  │  │  [THEME THUMBNAIL IMG]  │  │ [THEME THUMBNAIL IMG]│
│                         │  │                         │  │                      │
│   Summer Essentials     │  │   Wedding Collection    │  │  Office Setup Bundle │
│   ⭐ Featured           │  │   ⭐ Featured           │  │                      │
│                         │  │                         │  │                      │
│   12 Products           │  │   8 Products            │  │  15 Products         │
│   Starting at ₹599      │  │   Starting at ₹2,499    │  │  Starting at ₹899    │
│                         │  │                         │  │                      │
│   [View Theme →]        │  │   [View Theme →]        │  │  [View Theme →]      │
└─────────────────────────┘  └─────────────────────────┘  └──────────────────────┘

═══════════════════════════════════════════════════════════════════
```

### **7.2 Customer Theme Detail Page**

```
═══════════════════════════════════════════════════════════════════
                    SUMMER ESSENTIALS THEME
═══════════════════════════════════════════════════════════════════

┌─────────────────────────────────────────────────────────────────┐
│                   [BANNER IMAGE - Full Width]                   │
│                                                                 │
│            Summer Essentials                                    │
│            Hand-picked summer products for comfort and style    │
└─────────────────────────────────────────────────────────────────┘

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

KEY HIGHLIGHTS:
  ✔ Lightweight fabrics
  ✔ Breathable material  
  ✔ Seasonal offers

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

PRODUCTS IN THIS THEME (12 items)                    Total: ₹8,450

┌────────────────┐  ┌────────────────┐  ┌────────────────┐
│ [Product Img]  │  │ [Product Img]  │  │ [Product Img]  │
│                │  │                │  │                │
│ Beach Towel    │  │ Sunglasses     │  │ Sun Hat        │
│ SKU: BT-001    │  │ SKU: SG-002    │  │ SKU: SH-003    │
│                │  │                │  │                │
│ ₹599           │  │ ₹1,299         │  │ ₹799           │
│ ⭐ 4.5 (120)   │  │ ⭐ 4.8 (89)    │  │ ⭐ 4.3 (45)    │
│                │  │                │  │                │
│ In Stock ✅    │  │ In Stock ✅    │  │ Out of Stock ❌│
│                │  │                │  │                │
│ [Add to Cart]  │  │ [Add to Cart]  │  │ [Notify Me]    │
└────────────────┘  └────────────────┘  └────────────────┘

... (9 more products)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                    [Add Theme to Cart]  [Buy Now]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### **7.3 Admin Theme Listing Page**

```
═══════════════════════════════════════════════════════════════════
                       ADMIN - MANAGE THEMES
═══════════════════════════════════════════════════════════════════

[+ Create New Theme]                    🔍 Search: [____________]

Filters:  [All Statuses ▼]  [All Types ▼]  [All Vendors ▼]

┌─────────────────────────────────────────────────────────────────┐
│ ID  │ Title              │ Type     │ Status    │ Products │ Actions│
├─────┼────────────────────┼──────────┼───────────┼──────────┼────────┤
│ 12  │ Summer Essentials  │ PLATFORM │ PUBLISHED │    12    │ [Edit] │
│     │ ⭐ Featured        │          │           │          │ [Archive]
│     │ Created: Mar 1     │          │           │          │ [View]  │
├─────┼────────────────────┼──────────┼───────────┼──────────┼────────┤
│ 11  │ Wedding Collection │ CAMPAIGN │ DRAFT     │     8    │ [Edit] │
│     │ Campaign: Apr 1-30 │          │ Step 2/3  │          │ [Publish]
│     │ ⚠ Incomplete       │          │           │          │        │
├─────┼────────────────────┼──────────┼───────────┼──────────┼────────┤
│ 10  │ Corporate Gifts    │ VENDOR   │ PUBLISHED │    15    │ [Edit] │
│     │ Vendor: ABC Corp   │          │           │          │ [View]  │
└─────────────────────────────────────────────────────────────────┘

Pagination: [< Prev]  Page 1 of 5  [Next >]
═══════════════════════════════════════════════════════════════════
```

### **7.4 Admin Create Theme Screen (3-Step Wizard)**

```
═══════════════════════════════════════════════════════════════════
                    CREATE NEW THEME - STEP 1/3
                        Basic Details
═══════════════════════════════════════════════════════════════════

Progress:  [████░░░░░░] 33%

┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│  Theme Type: (*) Platform  ( ) Vendor  ( ) Campaign            │
│                                                                 │
│  Theme Name: *                                                  │
│  [_____________________________________________]                │
│                                                                 │
│  Theme Description: *                                           │
│  [_____________________________________________]                │
│  [_____________________________________________]                │
│  Min 10 characters (42/500)                                     │
│                                                                 │
│  SEO Meta Description:                                          │
│  [_____________________________________________]                │
│  Recommended for better search visibility (0/300)               │
│                                                                 │
│  Key Features: (Optional)                                       │
│  [+ Add Feature]                                                │
│  • Lightweight fabrics                          [Remove]        │
│  • Breathable material                          [Remove]        │
│                                                                 │
│  Featured Theme: [✓] Show on homepage                           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘

                [Save as Draft]          [Next: Media →]

═══════════════════════════════════════════════════════════════════

═══════════════════════════════════════════════════════════════════
                    CREATE NEW THEME - STEP 2/3
                        Images & Media
═══════════════════════════════════════════════════════════════════

Progress:  [████████░░] 66%

┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│  Thumbnail Image: * (Required for publish)                      │
│  ┌──────────────────┐                                           │
│  │                  │                                           │
│  │   [PREVIEW]      │  [Upload Image]  [Remove]                │
│  │                  │                                           │
│  └──────────────────┘                                           │
│  Recommended: 800x600px, max 2MB                                │
│                                                                 │
│  Banner Image: (Optional)                                       │
│  ┌──────────────────────────────────────┐                      │
│  │                                      │                      │
│  │   [PREVIEW - Wide Banner]            │  [Upload]  [Remove]  │
│  │                                      │                      │
│  └──────────────────────────────────────┘                      │
│  Recommended: 1920x400px, max 5MB                              │
│                                                                 │
│  OpenGraph Image: (Optional, for social sharing)                │
│  [Upload Image]                                                 │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘

         [← Back]       [Save as Draft]       [Next: Products →]

═══════════════════════════════════════════════════════════════════

═══════════════════════════════════════════════════════════════════
                    CREATE NEW THEME - STEP 3/3
                        Map Products
═══════════════════════════════════════════════════════════════════

Progress:  [██████████] 100%

┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│  Search Products: [___________________________] [Search]        │
│                                                                 │
│  Available Products (Showing 50 of 245)                         │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ ☐ Beach Towel (SKU-BT-001) - ₹599 - In Stock             │ │
│  │ ☑ Sunglasses (SKU-SG-002) - ₹1,299 - In Stock            │ │
│  │ ☑ Sun Hat (SKU-SH-003) - ₹799 - Out of Stock ⚠           │ │
│  │ ☐ Beach Ball (SKU-BB-004) - ₹299 - In Stock              │ │
│  │ ☑ Flip Flops (SKU-FF-005) - ₹399 - In Stock              │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  Selected Products: 3                                           │
│  Total Theme Price: ₹2,497                                      │
│                                                                 │
│  ⚠ Warning: 1 product is out of stock                          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘

         [← Back]       [Save as Draft]       [Validate & Publish]

═══════════════════════════════════════════════════════════════════
```

---

## **8. VALIDATION STRATEGY**

### **8.1 Validation Layers**

```
┌──────────────────────────────────────────────────────────────┐
│                    VALIDATION ARCHITECTURE                   │
└──────────────────────────────────────────────────────────────┘

Layer 1: Schema Validation (Pydantic)
  ↓
  - Field types, lengths, formats
  - Regex patterns (slug validation)
  - Field-level business rules

Layer 2: Service Validation (ThemeService)
  ↓
  - Permission checks (RBAC)
  - Ownership validation
  - Slug uniqueness
  - Product existence

Layer 3: Domain Validation (ThemePublishValidator)
  ↓
  - Cross-field validation
  - State-specific rules
  - Product eligibility (PUBLISHED only)
  - Stock availability checks

Layer 4: Database Constraints
  ↓
  - Unique constraints (slug)
  - Foreign keys
  - Check constraints (campaign dates)
```

### **8.2 Validation Rules Summary**

| **Rule**                        | **Validation Point**    | **Error Code**           |
|---------------------------------|-------------------------|--------------------------|
| Theme name 3-200 chars          | Schema (Step 1)         | INVALID_THEME_NAME       |
| Slug uniqueness                 | Service (Step 1)        | DUPLICATE_SLUG           |
| Thumbnail required for publish  | Validator (Publish)     | MISSING_THUMBNAIL        |
| Min 1 product for publish       | Validator (Publish)     | NO_PRODUCTS_MAPPED       |
| Only PUBLISHED products         | Service (Step 3)        | DRAFT_PRODUCT_NOT_ALLOWED|
| Valid campaign dates            | Schema + Validator      | INVALID_CAMPAIGN_DATES   |
| VENDOR theme has vendor_id      | Database Constraint     | CONSTRAINT_VIOLATION     |

---

## **9. ADVANCED DESIGN CONSIDERATIONS**

### **9.1 How to Prevent Mapping DRAFT Products**

**Problem:** Themes should only contain PUBLISHED products, but products can be unpublished after mapping.

**Solution:**

1. **At Mapping Time (Step 3):**
   ```python
   # In ThemeProductMappingService
   async def validate_products(self, product_ids: List[int]):
       stmt = select(Product).where(
           Product.id.in_(product_ids),
           Product.status == ProductStatus.PUBLISHED
       )
       products = await self.db.execute(stmt)
       
       if len(products) != len(product_ids):
           # Some products are missing or not PUBLISHED
           raise ValidationError("Only PUBLISHED products can be added")
   ```

2. **At Display Time (Customer View):**
   ```python
   # In theme detail endpoint
   stmt = (
       select(ThemeProduct)
       .join(Product)
       .where(
           ThemeProduct.theme_id == theme_id,
           Product.status == ProductStatus.PUBLISHED  # Runtime filter
       )
   )
   ```

3. **Background Job (Integrity Check):**
   ```python
   # Celery task runs daily
   async def audit_theme_product_integrity():
       """
       Find themes with unpublished products and notify admins.
       """
       themes_with_draft_products = await db.execute(
           select(Theme)
           .join(ThemeProduct)
           .join(Product)
           .where(Product.status != ProductStatus.PUBLISHED)
       )
       # Send notification to admins
   ```

### **9.2 How to Handle Product Removal**

**Scenario 1: Admin Deletes Product**
- Product deletion is CASCADE → ThemeProduct records auto-deleted
- Theme remains valid if at least 1 product remains
- Background job checks themes with 0 products → auto-archive or notify admin

**Scenario 2: Product Unpublished**
- ThemeProduct mapping remains in DB
- Runtime queries filter by Product.status == PUBLISHED
- Theme may show fewer products to customers
- Admin dashboard shows warning: "Theme has unpublished products"

**Scenario 3: Manual Product Removal from Theme**
- DELETE endpoint: `DELETE /api/v1/admin/themes/{theme_id}/products/{product_id}`
- Soft delete or hard delete (configurable)
- Recalculate theme price after removal

### **9.3 How to Handle Theme Update After Publish**

**Approach: Versioning + Immutable Published Themes**

```python
class ThemeUpdateStrategy:
    """
    Strategy for handling theme edits after publish.
    """
    
    STRATEGY_1_DIRECT_EDIT = """
    Allow editing published themes directly.
    
    Pros: Simple, immediate changes
    Cons: No rollback, customers see changes immediately
    
    Rules:
    - Allow title/description edits
    - Block adding/removing products (require unpublish)
    - Audit trail tracks all changes
    """
    
    STRATEGY_2_UNPUBLISH_EDIT_REPUBLISH = """
    Require unpublish before editing.
    
    Pros: Clear state separation
    Cons: Downtime while editing
    
    Workflow:
    1. Admin clicks "Edit Theme"
    2. System: PUBLISHED → UNPUBLISHED
    3. Admin makes changes
    4. Admin re-publishes
    """
    
    STRATEGY_3_VERSION_BASED = """
    Create new version for edits (Git-like branching).
    
    Pros: Zero downtime, rollback support
    Cons: Complex implementation
    
    Workflow:
    1. Admin clicks "Edit Theme" on published theme
    2. System creates new DRAFT with parent_theme_id
    3. Admin edits draft version
    4. On publish: Atomic swap (old PUBLISHED → ARCHIVED, new DRAFT → PUBLISHED)
    """
```

**Recommended:** **Strategy 2** (Unpublish-Edit-Republish) for MVP, migrate to **Strategy 3** (Versioning) for scale.

### **9.4 How to Avoid N+1 Queries**

**Problem:** Loading theme with 50 products × 5 images × 3 variants = 750+ queries

**Solution: Strategic Eager Loading**

```python
# BAD: N+1 Query Pattern
theme = await db.execute(select(Theme).where(Theme.id == theme_id))
for theme_product in theme.theme_products:  # Query 1
    product = await db.get(Product, theme_product.product_id)  # Query N
    for image in product.images:  # Query N*M
        ...

# GOOD: Eager Loading with selectinload
stmt = (
    select(Theme)
    .options(
        selectinload(Theme.theme_products)
        .selectinload(ThemeProduct.product)
        .selectinload(Product.images)
    )
    .where(Theme.id == theme_id)
)
theme = (await db.execute(stmt)).scalar_one()

# Total queries: 4 (Theme → ThemeProducts → Products → Images)
```

**Query Performance Table:**

| **Scenario**              | **Without Eager Load** | **With Eager Load** |
|---------------------------|------------------------|---------------------|
| Theme with 10 products    | 11 queries             | 4 queries           |
| Theme with 50 products    | 51 queries             | 4 queries           |
| Theme with 100 products   | 101 queries            | 4 queries           |

### **9.5 How to Scale to 10,000+ Themes**

**Challenge Areas:**

1. **Database Query Performance**
   - Add composite indexes: (status, theme_type), (vendor_id, status)
   - Materialized view for featured themes
   - Partition themes by created_at (yearly partitions)

2. **API Response Time**
   - Redis cache for theme list responses (TTL: 5 minutes)
   - CDN caching for published themes
   - Database query result caching

3. **Product Mapping at Scale**
   - Batch product validation (100 products at once)
   - Async product validation using Celery
   - Denormalize product count in themes table

4. **Search & Filtering**
   - Elasticsearch for full-text search on themes
   - Pre-computed aggregates (products_count, avg_price)
   - Faceted search caching

**Caching Strategy:**

```python
# Redis Cache Keys
CACHE_THEME_DETAIL = "theme:detail:{theme_id}"
CACHE_THEME_LIST = "theme:list:{page}:{filters_hash}"
CACHE_THEME_PRODUCTS = "theme:products:{theme_id}"
CACHE_FEATURED_THEMES = "theme:featured"

# Cache Invalidation Rules
- On theme publish: Invalidate all list caches
- On product update: Invalidate related theme caches
- On theme edit: Invalidate specific theme cache
- TTL: 5 minutes for list, 15 minutes for detail
```

---

## **10. SECURITY CONSIDERATIONS**

### **10.1 Multi-Tenant Isolation**

**Threat:** Vendor A accessing/editing Vendor B's themes

**Mitigation:**

```python
# In ThemeVisibilityService
def can_edit_theme(self, theme: Theme, user: User) -> bool:
    # Admin can edit all themes
    if user.user_type == UserType.ADMIN:
        return True
    
    # Vendor admin can only edit their own vendor themes
    if user.user_type == UserType.VENDOR_ADMIN:
        if theme.theme_type != ThemeType.VENDOR:
            return False
        if theme.vendor_id != user.profile.vendor_id:
            return False  # Prevent cross-tenant access
        return True
    
    return False
```

### **10.2 RBAC Enforcement**

**Permission Matrix:**

| **Action**                | **SUPER_ADMIN** | **ADMIN** | **VENDOR_ADMIN** | **VENDOR_EMPLOYEE** |
|---------------------------|-----------------|-----------|------------------|---------------------|
| Create PLATFORM theme     | ✅              | ✅        | ❌               | ❌                  |
| Create VENDOR theme       | ✅              | ✅        | ✅ (own vendor)  | ❌                  |
| Edit own VENDOR theme     | ✅              | ✅        | ✅               | ❌                  |
| Edit other VENDOR theme   | ✅              | ✅        | ❌               | ❌                  |
| Publish theme             | ✅              | ✅        | ✅ (own only)    | ❌                  |
| View DRAFT theme          | ✅              | ✅        | ✅ (own only)    | ❌                  |
| View PUBLISHED theme      | ✅              | ✅        | ✅               | ✅                  |

### **10.3 Input Validation & Sanitization**

```python
# XSS Prevention
from bleach import clean

def sanitize_theme_description(description: str) -> str:
    """Remove unsafe HTML/JS from theme description."""
    return clean(description, tags=['p', 'br', 'b', 'i'], strip=True)

# SQL Injection Prevention
- Use SQLAlchemy ORM (parameterized queries)
- Never use raw SQL with f-strings

# Path Traversal Prevention
def validate_image_url(url: str) -> bool:
    """Ensure image URL is safe."""
    if "../" in url or "..\\" in url:
        raise ValueError("Path traversal detected")
    return True
```

---

## **11. SCALABILITY CONSIDERATIONS**

### **11.1 Database Optimization**

**Indexing Strategy:**

```sql
-- High-cardinality queries
CREATE INDEX idx_themes_vendor_status ON themes(vendor_id, status);
CREATE INDEX idx_themes_type_status ON themes(theme_type, status);
CREATE INDEX idx_themes_slug ON themes(slug);  -- Already unique
CREATE INDEX idx_themes_created_at ON themes(created_at DESC);

-- Featured themes (frequent access)
CREATE INDEX idx_themes_featured ON themes(is_featured, display_order) 
WHERE status = 'PUBLISHED';

-- Campaign themes (time-based queries)
CREATE INDEX idx_themes_campaign_dates ON themes(campaign_start_date, campaign_end_date) 
WHERE theme_type = 'CAMPAIGN';

-- Covering index for list view
CREATE INDEX idx_themes_list_covering 
ON themes(status, theme_type, is_featured) 
INCLUDE (id, title, slug, thumbnail_image_url);
```

**Query Patterns:**

```python
# Pattern 1: Featured Themes (Homepage)
# Expected: < 50ms for 10K+ themes
stmt = (
    select(Theme)
    .where(Theme.status == ThemeStatus.PUBLISHED, Theme.is_featured == True)
    .order_by(Theme.display_order, Theme.created_at.desc())
    .limit(6)
)

# Pattern 2: Vendor Theme List
# Expected: < 100ms for 1M+ themes
stmt = (
    select(Theme)
    .where(Theme.vendor_id == vendor_id, Theme.status == ThemeStatus.PUBLISHED)
    .order_by(Theme.created_at.desc())
    .offset((page - 1) * page_size)
    .limit(page_size)
)
```

### **11.2 Caching Architecture**

```
┌──────────────────────────────────────────────────────────────┐
│                     CACHING LAYERS                           │
└──────────────────────────────────────────────────────────────┘

Layer 1: CDN Edge Cache (CloudFlare/AWS CloudFront)
  ↓ (Published themes, static assets)
  - TTL: 1 hour
  - Purge on theme publish/unpublish

Layer 2: Redis Application Cache
  ↓ (Theme lists, featured themes)
  - TTL: 5-15 minutes
  - Cache warming on deployment

Layer 3: PostgreSQL Query Cache
  ↓ (Database-level caching)
  - Shared buffers configuration
  - Prepared statement caching

Layer 4: Application Cache (LRU)
  ↓ (In-memory Python cache)
  - Short-lived (1 minute)
  - Per-worker process
```

### **11.3 Load Testing Targets**

```yaml
Performance SLA:
  Theme List API:
    Response Time: < 200ms (p95)
    Throughput: 1,000 req/sec
    
  Theme Detail API:
    Response Time: < 300ms (p95)
    Includes: 50 products with images
    
  Theme Create (Step 1-3):
    Total Time: < 2 seconds
    
Database:
  Max Themes: 100,000+
  Max Products per Theme: 500
  Max Concurrent Admins: 50
  
Cache Hit Rate:
  Featured Themes: > 95%
  Published Themes: > 80%
```

---

## **12. PRODUCT REMOVAL & UPDATES**

### **12.1 Product Lifecycle Impact**

**Scenario: Product is Unpublished**

```python
# Impact on Themes
- Theme remains PUBLISHED
- Product removed from customer view (runtime filter)
- Admin sees warning: "Theme contains unpublished products"
- Background job sends alert to admin

# Implementation
async def filter_published_products(theme: Theme) -> List[Product]:
    """Runtime filter for customer-facing endpoints."""
    return [
        tp.product for tp in theme.theme_products
        if tp.product.status == ProductStatus.PUBLISHED
    ]
```

**Scenario: Product is Deleted**

```python
# Database CASCADE behavior
ThemeProduct.product_id → FK(products.id, ON DELETE CASCADE)

# Impact:
- ThemeProduct mapping auto-deleted
- Theme may have fewer products
- If products_count reaches 0:
  - Admin receives notification
  - Theme auto-unpublished (optional business rule)
```

**Scenario: Product Price Changes**

```python
# Impact on Themes:
- Theme price is DERIVED (sum of product prices)
- Price change immediately reflects in theme
- No data staleness issue
- Customer always sees current prices

# For historical price tracking:
- Kit entity (order-time snapshot) freezes prices
```

### **12.2 Theme Update After Publish**

**Allowed Updates (Without Unpublishing):**
- ✅ Title, description (content updates)
- ✅ SEO metadata
- ✅ Featured flag toggle
- ✅ Display order

**Blocked Updates (Require Unpublish):**
- ❌ Adding/removing products
- ❌ Changing theme type
- ❌ Changing vendor_id
- ❌ Campaign date changes

**Implementation:**

```python
@router.patch("/{theme_id}")
async def update_theme(theme_id: int, data: ThemeUpdate, user: User):
    theme = await get_theme(theme_id)
    
    # Allow minor edits on published themes
    if theme.status == ThemeStatus.PUBLISHED:
        allowed_fields = {'title', 'description', 'meta_description', 'is_featured'}
        update_fields = set(data.dict(exclude_unset=True).keys())
        
        if not update_fields.issubset(allowed_fields):
            raise HTTPException(
                status_code=400,
                detail="Cannot modify product mappings on published theme. Unpublish first."
            )
    
    # Apply updates...
```

---

## **13. QUERY OPTIMIZATION STRATEGIES**

### **13.1 N+1 Query Prevention**

**Bad Pattern:**
```python
# Controller fetches themes
themes = await db.execute(select(Theme))

# For each theme, fetch products (N+1)
for theme in themes:
    products = await db.execute(
        select(ThemeProduct).where(ThemeProduct.theme_id == theme.id)
    )
```

**Good Pattern:**
```python
# Single query with joins and eager loading
stmt = (
    select(Theme)
    .options(
        selectinload(Theme.theme_products)
        .selectinload(ThemeProduct.product)
        .selectinload(Product.images)
    )
    .order_by(Theme.created_at.desc())
)
themes = (await db.execute(stmt)).scalars().all()

# Result: 4 queries total (Theme, ThemeProducts, Products, Images)
```

### **13.2 Pagination with Count Optimization**

**Standard Pagination:**
```python
# Problem: COUNT(*) is slow on large tables
total = await db.execute(select(func.count()).select_from(Theme))
themes = await db.execute(select(Theme).offset(offset).limit(limit))
```

**Optimized Pagination:**
```python
# Use index-only scan for count
total_stmt = select(func.count(Theme.id)).where(Theme.status == status)
total = (await db.execute(total_stmt)).scalar()

# Or use estimated count for large datasets:
if total > 10000:
    # Approximate count (fast)
    total = "10000+"
```

### **13.3 Materialized Views for Hot Paths**

```sql
-- Materialized view for featured themes
CREATE MATERIALIZED VIEW featured_themes_mv AS
SELECT 
    t.id,
    t.title,
    t.slug,
    t.thumbnail_image_url,
    COUNT(tp.product_id) as products_count,
    MIN(p.base_price) as starting_price
FROM themes t
LEFT JOIN theme_products tp ON t.id = tp.theme_id
LEFT JOIN products p ON tp.product_id = p.id
WHERE t.status = 'PUBLISHED' AND t.is_featured = TRUE
GROUP BY t.id
ORDER BY t.display_order, t.created_at DESC;

-- Refresh strategy
REFRESH MATERIALIZED VIEW featured_themes_mv;  -- Manual refresh after theme updates
```

---

## **14. FUTURE ENHANCEMENT ROADMAP**

### **Phase 1: MVP (Current Scope)**
- ✅ 3-step theme creation
- ✅ Manual product mapping
- ✅ Publish validation
- ✅ RBAC enforcement
- ✅ Multi-tenant isolation

### **Phase 2: Dynamic Collections**
- 🔄 CATEGORY_BASED selection mode (auto-populate products)
- 🔄 HYBRID mode (category + manual additions/exclusions)
- 🔄 Smart filters (price range, stock availability)
- 🔄 Auto-refresh dynamic themes nightly

### **Phase 3: Advanced Merchandising**
- 🔄 Theme-level discounts (10% off entire theme)
- 🔄 Bundle pricing (buy theme, save 15%)
- 🔄 Cross-sell recommendations
- 🔄 A/B testing for theme layouts

### **Phase 4: Analytics & Insights**
- 🔄 Theme performance metrics (views, conversions)
- 🔄 Product performance within themes
- 🔄 Heatmaps for product click patterns
- 🔄 Theme ROI dashboard

### **Phase 5: Personalization**
- 🔄 User-specific theme recommendations
- 🔄 Behavioral targeting (show wedding themes to recently married)
- 🔄 Location-based themes (regional festivals)
- 🔄 AI-powered theme generation

---

## **15. ADMIN UI WIREFRAME (Detailed)**

### **Theme List Dashboard**

```
╔═══════════════════════════════════════════════════════════════════╗
║                    BIGIFT ADMIN - THEMES                          ║
╠═══════════════════════════════════════════════════════════════════╣
║                                                                   ║
║  [+ Create New Theme]                    🔍 [Search themes...]   ║
║                                                                   ║
║  Filters:                                                         ║
║  Status: [All ▼]  Type: [All ▼]  Vendor: [All ▼]  Featured: [ ] ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  ┌───────────────────────────────────────────────────────────┐  ║
║  │ ID: 12  |  Summer Essentials  ⭐                          │  ║
║  │ ┌────────────┐                                            │  ║
║  │ │ [Thumb]    │  Type: PLATFORM  |  Status: PUBLISHED      │  ║
║  │ │ [Image]    │  Products: 12  |  Created: Mar 1, 2026    │  ║
║  │ └────────────┘  Price Range: ₹599 - ₹2,999               │  ║
║  │                                                            │  ║
║  │  [Edit]  [Unpublish]  [View Public]  [Analytics]  [Copy] │  ║
║  └───────────────────────────────────────────────────────────┘  ║
║                                                                   ║
║  ┌───────────────────────────────────────────────────────────┐  ║
║  │ ID: 11  |  Wedding Collection                             │  ║
║  │ ┌────────────┐                                            │  ║
║  │ │ [No Image] │  Type: CAMPAIGN  |  Status: DRAFT ⚠       │  ║
║  │ │            │  Products: 0  |  Created: Feb 28, 2026    │  ║
║  │ └────────────┘  Progress: Step 1/3 Complete              │  ║
║  │                                                            │  ║
║  │  ⚠ Missing: Thumbnail, Products                           │  ║
║  │  [Continue Editing]  [Delete Draft]                       │  ║
║  └───────────────────────────────────────────────────────────┘  ║
║                                                                   ║
║  Showing 1-10 of 48 themes   [◄ Prev]  Page 1 of 5  [Next ►]   ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
```

### **Theme Creation Wizard - Step 1**

```
╔═══════════════════════════════════════════════════════════════════╗
║              CREATE NEW THEME - Step 1 of 3                       ║
║                      Basic Details                                ║
╠═══════════════════════════════════════════════════════════════════╣
║                                                                   ║
║  Progress: [████████░░░░░░░░░░░░░░] 33%                          ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  Theme Type: *                                                    ║
║  ( ) Platform Theme       - Visible to all customers             ║
║  (•) Campaign Theme       - Time-bound marketing theme           ║
║  ( ) Vendor Theme         - Vendor-specific collection           ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  Theme Name: *                                                    ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │ Summer Essentials                                           │ ║
║  └─────────────────────────────────────────────────────────────┘ ║
║  3-200 characters (17/200)                                        ║
║                                                                   ║
║  Theme Description: *                                             ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │ Hand-picked summer products for comfort and style.          │ ║
║  │ Perfect for beach days, outdoor activities, and warm        │ ║
║  │ weather adventures.                                         │ ║
║  └─────────────────────────────────────────────────────────────┘ ║
║  Minimum 10 characters (98/1000)                                  ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  SEO Optimization (Optional but Recommended)                      ║
║                                                                   ║
║  Meta Description:                                                ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │ Explore our best summer collection with lightweight fabrics│ ║
║  └─────────────────────────────────────────────────────────────┘ ║
║  Recommended: 50-160 characters (64/300)                          ║
║                                                                   ║
║  Meta Keywords: (comma-separated)                                 ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │ summer, gifts, beach, outdoor, seasonal                     │ ║
║  └─────────────────────────────────────────────────────────────┘ ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  Key Features: (Bullet points displayed to customers)             ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │ • Lightweight fabrics                            [Remove]   │ ║
║  │ • Breathable material                            [Remove]   │ ║
║  │ • Seasonal offers                                [Remove]   │ ║
║  └─────────────────────────────────────────────────────────────┘ ║
║  [+ Add Feature]                                                  ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  Display Options:                                                 ║
║  [✓] Feature this theme on homepage                              ║
║  [ ] Mark as trending                                            ║
║                                                                   ║
║  ═════════════════════════════════════════════════════════════  ║
║                                                                   ║
║  [Cancel]     [Save as Draft]              [Next: Media →]       ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
```

### **Theme Creation Wizard - Step 2**

```
╔═══════════════════════════════════════════════════════════════════╗
║              CREATE NEW THEME - Step 2 of 3                       ║
║                    Images & Media                                 ║
╠═══════════════════════════════════════════════════════════════════╣
║                                                                   ║
║  Progress: [████████████████░░░░░░░░] 66%                        ║
║                                                                   ║
║  Theme: Summer Essentials (ID: 12)                                ║
║  Status: DRAFT  |  Created: Mar 1, 2026                           ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  THUMBNAIL IMAGE: * (Required for publishing)                     ║
║                                                                   ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │                                                             │ ║
║  │                  ┌──────────────────┐                      │ ║
║  │                  │                  │                      │ ║
║  │                  │   [PREVIEW]      │                      │ ║
║  │                  │  Summer Theme    │                      │ ║
║  │                  │   800 x 600      │                      │ ║
║  │                  │                  │                      │ ║
║  │                  └──────────────────┘                      │ ║
║  │                                                             │ ║
║  │             [Choose File]  [Remove Image]                  │ ║
║  │                                                             │ ║
║  └─────────────────────────────────────────────────────────────┘ ║
║  Recommended: 800x600px, JPG/PNG, max 2MB                         ║
║  Current: uploads/themes/summer-thumbnail.jpg                     ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  BANNER IMAGE: (Optional - for theme detail page hero)            ║
║                                                                   ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │                                                             │ ║
║  │   ┌────────────────────────────────────────────────────┐   │ ║
║  │   │                                                    │   │ ║
║  │   │    [PREVIEW - Wide Banner 1920 x 400]              │   │ ║
║  │   │                                                    │   │ ║
║  │   └────────────────────────────────────────────────────┘   │ ║
║  │                                                             │ ║
║  │                  [Choose File]  [Remove]                    │ ║
║  │                                                             │ ║
║  └─────────────────────────────────────────────────────────────┘ ║
║  Recommended: 1920x400px, JPG/PNG, max 5MB                        ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  SOCIAL SHARING IMAGE: (Optional - OpenGraph)                     ║
║  [Choose File]                                                    ║
║  Recommended: 1200x630px for Facebook/LinkedIn sharing            ║
║                                                                   ║
║  ═════════════════════════════════════════════════════════════  ║
║                                                                   ║
║  [← Previous]    [Save as Draft]         [Next: Products →]      ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
```

### **Theme Creation Wizard - Step 3**

```
╔═══════════════════════════════════════════════════════════════════╗
║              CREATE NEW THEME - Step 3 of 3                       ║
║                      Map Products                                 ║
╠═══════════════════════════════════════════════════════════════════╣
║                                                                   ║
║  Progress: [████████████████████████] 100%                        ║
║                                                                   ║
║  Theme: Summer Essentials (ID: 12)                                ║
║  Status: DRAFT  |  Step 2 Complete ✓                             ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  SEARCH & SELECT PRODUCTS:                                        ║
║                                                                   ║
║  🔍 [Search by name or SKU...]          [Filters ▼]              ║
║  Filter: [All Categories ▼]  [PUBLISHED Only ✓]  [In Stock ✓]   ║
║                                                                   ║
║  Available Products (Showing 20 of 245)                           ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │ ┌─────┐                                                     │ ║
║  │ │[Img]│ ☑  Beach Towel Premium                             │ ║
║  │ └─────┘    SKU: BT-001  |  ₹599  |  Stock: 45  |  ⭐ 4.5   │ ║
║  │            Category: Home & Living                          │ ║
║  ├─────────────────────────────────────────────────────────────┤ ║
║  │ ┌─────┐                                                     │ ║
║  │ │[Img]│ ☑  Sunglasses Polarized                            │ ║
║  │ └─────┘    SKU: SG-002  |  ₹1,299  |  Stock: 120  |  ⭐ 4.8│ ║
║  │            Category: Fashion Accessories                    │ ║
║  ├─────────────────────────────────────────────────────────────┤ ║
║  │ ┌─────┐                                                     │ ║
║  │ │[Img]│ ☐  Beach Ball                                      │ ║
║  │ └─────┘    SKU: BB-004  |  ₹299  |  Stock: 200  |  ⭐ 4.2 │ ║
║  │            Category: Sports & Outdoors                      │ ║
║  └─────────────────────────────────────────────────────────────┘ ║
║                                                                   ║
║  [Load More Products...]                                          ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  SELECTED PRODUCTS (3 items):                                     ║
║                                                                   ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │ 1. [≡] Beach Towel Premium          ₹599      [Remove]     │ ║
║  │ 2. [≡] Sunglasses Polarized         ₹1,299    [Remove]     │ ║
║  │ 3. [≡] Sun Hat Wide Brim            ₹799      [Remove]     │ ║
║  └─────────────────────────────────────────────────────────────┘ ║
║                                                                   ║
║  Theme Total: ₹2,697  |  3 Products  |  2 In Stock ✅            ║
║                                                                   ║
║  ⚠ Notice: 'Sun Hat' is out of stock - customers cannot order    ║
║                                                                   ║
║  ═════════════════════════════════════════════════════════════  ║
║                                                                   ║
║  [← Previous]    [Save as Draft]      [Validate & Publish →]     ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
```

### **Publish Validation Screen**

```
╔═══════════════════════════════════════════════════════════════════╗
║                   THEME PUBLISH VALIDATION                        ║
╠═══════════════════════════════════════════════════════════════════╣
║                                                                   ║
║  Theme: Summer Essentials (ID: 12)                                ║
║  Current Status: DRAFT                                            ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  VALIDATION CHECKLIST:                                            ║
║                                                                   ║
║  ✅ Step 1: Basic Details Complete                                ║
║     ✓ Theme name present                                          ║
║     ✓ Theme description present (98 chars)                        ║
║     ✓ Slug generated: summer-essentials                           ║
║                                                                   ║
║  ✅ Step 2: Media Complete                                        ║
║     ✓ Thumbnail image uploaded                                    ║
║     ✓ Banner image uploaded                                       ║
║     ⚠ OpenGraph image missing (recommended for social sharing)   ║
║                                                                   ║
║  ✅ Step 3: Products Mapped                                       ║
║     ✓ 3 products mapped                                           ║
║     ✓ All products are PUBLISHED                                  ║
║     ⚠ 1 product is out of stock (Sun Hat)                        ║
║                                                                   ║
║  ─────────────────────────────────────────────────────────────── ║
║                                                                   ║
║  STATUS: ✅ READY TO PUBLISH                                      ║
║                                                                   ║
║  Warnings (1):                                                    ║
║  ⚠ 'Sun Hat' has 0 stock - will not be orderable                 ║
║                                                                   ║
║  Reason for Publishing: (Optional)                                ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │ Ready for summer campaign launch                            │ ║
║  └─────────────────────────────────────────────────────────────┘ ║
║                                                                   ║
║  ═════════════════════════════════════════════════════════════  ║
║                                                                   ║
║  [Cancel]                           [✓ Publish Theme]            ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
```

---

## **16. CUSTOMER-FACING WIREFRAMES**

### **Homepage Theme Carousel**

```
═══════════════════════════════════════════════════════════════════
                    🎁 BIGGIFT - CURATED COLLECTIONS
═══════════════════════════════════════════════════════════════════

                      FEATURED THEMES

  ◄                                                            ►

  ┌───────────────────────┐  ┌───────────────────────┐  ┌────────────────────┐
  │ ┌───────────────────┐ │  │ ┌───────────────────┐ │  │ ┌────────────────┐ │
  │ │                   │ │  │ │                   │ │  │ │                │ │
  │ │  [Thumbnail Img]  │ │  │ │  [Thumbnail Img]  │ │  │ │ [Thumbnail Img]│ │
  │ │  Summer Essentials│ │  │ │ Wedding Collection│ │  │ │ Office Setup   │ │
  │ │                   │ │  │ │                   │ │  │ │                │ │
  │ └───────────────────┘ │  │ └───────────────────┘ │  │ └────────────────┘ │
  │                       │  │                       │  │                    │
  │ ⭐ Featured           │  │ ⭐ Featured           │  │ 💼 Professional     │
  │ 12 Products           │  │ 8 Products            │  │ 15 Products        │
  │                       │  │                       │  │                    │
  │ From ₹599             │  │ From ₹2,499           │  │ From ₹899          │
  │                       │  │                       │  │                    │
  │ [Explore Theme →]     │  │ [Explore Theme →]     │  │ [Explore Theme →]  │
  └───────────────────────┘  └───────────────────────┘  └────────────────────┘

═══════════════════════════════════════════════════════════════════
```

### **Theme Detail Page (Customer View)**

```
═══════════════════════════════════════════════════════════════════
                         BIGGIFT - THEMES
═══════════════════════════════════════════════════════════════════

Home > Themes > Summer Essentials

┌───────────────────────────────────────────────────────────────────┐
│                                                                   │
│               [═══ BANNER IMAGE - FULL WIDTH ═══]                 │
│                                                                   │
│                     Summer Essentials                             │
│        Hand-picked summer products for comfort and style          │
│                                                                   │
└───────────────────────────────────────────────────────────────────┘

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  KEY HIGHLIGHTS:
  ✔ Lightweight fabrics
  ✔ Breathable material
  ✔ Seasonal offers
  ✔ Free shipping on orders above ₹2,000

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  PRODUCTS IN THIS COLLECTION (12 items)          Total: ₹8,450
  
  Sort By: [Featured ▼]   Filter: [All Categories ▼] [In Stock Only ☑]

┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ ┌──────────────┐ │  │ ┌──────────────┐ │  │ ┌──────────────┐ │
│ │              │ │  │ │              │ │  │ │              │ │
│ │ [Product]    │ │  │ │ [Product]    │ │  │ │ [Product]    │ │
│ │ [Image]      │ │  │ │ [Image]      │ │  │ │ [Image]      │ │
│ │              │ │  │ │              │ │  │ │              │ │
│ └──────────────┘ │  │ └──────────────┘ │  │ └──────────────┘ │
│                  │  │                  │  │                  │
│ Beach Towel      │  │ Sunglasses       │  │ Sun Hat          │
│ Premium Quality  │  │ Polarized UV     │  │ Wide Brim        │
│                  │  │                  │  │                  │
│ ₹599             │  │ ₹1,299           │  │ ₹799             │
│ ⭐⭐⭐⭐⭐ 4.5   │  │ ⭐⭐⭐⭐⭐ 4.8   │  │ ⭐⭐⭐⭐ 4.3    │
│ (120 reviews)    │  │ (89 reviews)     │  │ (45 reviews)     │
│                  │  │                  │  │                  │
│ ✅ In Stock      │  │ ✅ In Stock      │  │ ❌ Out of Stock  │
│                  │  │                  │  │                  │
│ [Add to Cart]    │  │ [Add to Cart]    │  │ [Notify Me]      │
│ [Quick View]     │  │ [Quick View]     │  │                  │
└──────────────────┘  └──────────────────┘  └──────────────────┘

... (9 more product cards)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

              [Add All Available to Cart]   [Buy Complete Theme]

             Home Delivery Available  |  🔒 Secure Checkout

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  CUSTOMER REVIEWS (24)                            Average: ⭐ 4.6

  ⭐⭐⭐⭐⭐  "Perfect summer collection! All items arrived as expected."
  - Priya S. | Verified Purchase | Feb 20, 2026

  ⭐⭐⭐⭐  "Great quality products. Wish the hat was in stock."
  - Raj K. | Verified Purchase | Feb 18, 2026

  [Load More Reviews...]

═══════════════════════════════════════════════════════════════════
```

---

## **17. IMPLEMENTATION CHECKLIST**

### **Database Changes**
- [ ] Add `wizard_completeness` JSON column to `themes` table
- [ ] Add `key_features` JSON column to `themes` table
- [ ] Add `thumbnail_image_url` column to `themes` table
- [ ] Add migration script

### **Service Layer**
- [ ] Create `ThemeService` class
- [ ] Create `ThemePublishValidator` class
- [ ] Enhance `ThemeProductMappingService`
- [ ] Add unit tests for services

### **API Endpoints**
- [ ] Create `admin_step_routes.py`
- [ ] Implement Step 1 endpoint: `POST /admin/themes/step-1`
- [ ] Implement Step 2 endpoint: `PATCH /admin/themes/{id}/step-2`
- [ ] Implement Step 3 endpoint: `POST /admin/themes/{id}/step-3`
- [ ] Implement Validate endpoint: `GET /admin/themes/{id}/validate-publish`
- [ ] Implement Publish endpoint: `POST /admin/themes/{id}/publish`

### **Schemas**
- [ ] Create `step_schemas.py`
- [ ] Define `Step1ThemeCreate`, `Step2ThemeUpdate`, `Step3ProductMapping`
- [ ] Define `PublishValidationResponse`, `ThemePublishResponse`

### **Testing**
- [ ] Unit tests for `ThemeService`
- [ ] Unit tests for `ThemePublishValidator`
- [ ] Integration tests for 3-step workflow
- [ ] API tests for each step endpoint

### **Documentation**
- [ ] Update OpenAPI docs with step endpoints
- [ ] Create admin user guide
- [ ] Create developer integration guide

---

## **18. REFERENCE IMPLEMENTATION PATTERNS**

### **Service Pattern (Delegate Business Logic)**

```python
# ❌ WRONG: Business logic in route
@router.post("/themes")
async def create_theme(data: ThemeCreate, db: AsyncSession):
    # Slug generation
    slug = data.title.lower().replace(" ", "-")
    
    # Check uniqueness
    existing = await db.execute(select(Theme).where(Theme.slug == slug))
    if existing:
        raise HTTPException(400, "Slug exists")
    
    # Create theme
    theme = Theme(slug=slug, ...)
    db.add(theme)
    await db.commit()
    return theme


# ✅ CORRECT: Delegate to service
@router.post("/themes")
async def create_theme(
    data: ThemeCreate,
    db: AsyncSession,
    current_user: User = Depends(get_current_user)
):
    service = ThemeService(db)
    theme = await service.create_theme_step1(data, current_user)
    return theme
```

### **Validation Pattern (Structured Errors)**

```python
# ❌ WRONG: Generic error messages
if not theme.thumbnail_image_url:
    raise HTTPException(400, "Thumbnail missing")


# ✅ CORRECT: Structured validation results
validation = await ThemePublishValidator.validate_theme(db, theme)

if not validation.is_valid:
    raise HTTPException(
        status_code=400,
        detail={
            "message": "Theme validation failed",
            "errors": [
                {
                    "field": "thumbnail_image_url",
                    "message": "Thumbnail image is required for publishing",
                    "code": "MISSING_THUMBNAIL"
                }
            ]
        }
    )
```

---

## **19. CONCLUSION**

This architecture document provides a **production-grade, enterprise-level design** for the Themes module following **Clean Architecture** principles and the existing **multi-step product stepper pattern**.

### **Key Takeaways:**

✅ **3-Step Workflow** - Draft-first, incremental saves, publish validation  
✅ **Service-Oriented** - Zero business logic in routes  
✅ **Multi-Tenant Safe** - Strict vendor isolation  
✅ **RBAC Enforced** - Permission checks at every layer  
✅ **Validation-First** - Structured errors, pre-publish checks  
✅ **Scalable Design** - Optimized queries, caching, indexing  
✅ **Audit Trail** - Full state history tracking  

### **Next Steps:**

1. Review and approve architecture
2. Create database migration for new columns
3. Implement service layer (ThemeService, ThemePublishValidator)
4. Create `admin_step_routes.py` with 3 endpoints
5. Update schemas for step-based validation
6. Write comprehensive tests
7. Deploy to staging environment
8. Conduct QA and performance testing
9. Deploy to production with feature flag

**This design is ready for implementation.** No naive CRUD - this is enterprise-grade architecture built for scale, security, and maintainability.

---

**Document Status:** ✅ APPROVED FOR IMPLEMEN