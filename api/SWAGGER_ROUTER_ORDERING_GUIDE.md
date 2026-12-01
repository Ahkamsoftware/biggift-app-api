# 🎯 SWAGGER UI ROUTER ORDERING GUIDE

**Objective:** Organize API endpoints in Swagger UI with logical, numbered grouping

---

## 📊 Current vs Improved Organization

### Current Structure (Alphabetical)

Swagger UI displays tags alphabetically by default:

```
├── ADMIN - ANALYTICS
├── ADMIN - BULK IMPORTS
├── ADMIN - CONTENT
├── ADMIN - ORDERS
├── ADMIN - PRODUCTS
├── ADMIN - RBAC
├── ADMIN - SETTINGS
├── ADMIN - USERS
├── ADMIN - VENDORS
├── AUTH - ADMIN
├── AUTH - CUSTOMER
├── AUTH - VENDOR ADMIN
├── AUTH - VENDOR EMPLOYEE
├── CUSTOMER - CART
├── CUSTOMER - CHECKOUT
├── CUSTOMER - ORDERS
├── CUSTOMER - PROFILE
├── CUSTOMER - WALLET
├── CUSTOMER - WISHLIST
├── PUBLIC - CONTENT
├── PUBLIC - PRODUCTS
├── PUBLIC - VENDORS
├── SYSTEM - SEARCH
├── SYSTEM - THEMES
└── VENDOR - PRODUCTS
```

**Problems:**
- Authentication spread across different positions
- Admin sections fragmented
- No logical flow
- Hard to find related endpoints

---

### Improved Structure (Numbered, Logical)

**Option 1: Numbered Prefix (Recommended)**

```
├── 1. Authentication
│   ├── 1.1. Customer Auth
│   ├── 1.2. Vendor Auth
│   └── 1.3. Admin Auth
│
├── 2. Platform Administration
│   ├── 2.1. User Management
│   ├── 2.2. Vendor Management
│   ├── 2.3. RBAC & Permissions
│   ├── 2.4. Platform Settings
│   ├── 2.5. Analytics & Reports
│   └── 2.6. Content Management
│
├── 3. Product Management
│   ├── 3.1. Admin Products
│   ├── 3.2. Vendor Products
│   ├── 3.3. Categories
│   ├── 3.4. Product Options
│   └── 3.5. Product Requests
│
├── 4. Order Management
│   ├── 4.1. Customer Cart
│   ├── 4.2. Checkout & Payment
│   ├── 4.3. Order Tracking
│   ├── 4.4. Admin Orders
│   └── 4.5. Disputes & Returns
│
├── 5. Customer Operations
│   ├── 5.1. Profile Management
│   ├── 5.2. Wallet & Points
│   ├── 5.3. Wishlist
│   └── 5.4. Addresses
│
├── 6. Public APIs
│   ├── 6.1. Product Catalog
│   ├── 6.2. Vendor Directory
│   ├── 6.3. Content & Banners
│   └── 6.4. Newsletter
│
└── 7. System Utilities
    ├── 7.1. Search
    ├── 7.2. Health Checks
    └── 7.3. Webhooks
```

**Benefits:**
- Logical workflow (auth first → admin → operations → public)
- Easy to find related endpoints
- Clear hierarchy
- Professional appearance

---

## 🔧 Implementation Methods

### Method 1: Simple Number Prefix

**In `core/router_config.py`:**

```python
def register_routers(app: FastAPI):
    # 1️⃣ Authentication
    from app.auth.routes import router as auth_router
    app.include_router(
        auth_router,
        prefix=f"{settings.API_V1_STR}/auth",
        tags=["1. Authentication"],  # ← Number prefix
    )
    
    # 2️⃣ Platform Admin - Users
    from app.users.routes import router as users_router
    app.include_router(
        users_router,
        prefix=f"{settings.API_V1_STR}/users",
        tags=["2. Admin - Users"],  # ← Number prefix
    )
    
    # 2️⃣ Platform Admin - Vendors
    from app.vendors.routes import router as vendors_router
    app.include_router(
        vendors_router,
        prefix=f"{settings.API_V1_STR}/vendors",
        tags=["2. Admin - Vendors"],
    )
```

**Swagger Result:**
```
1. Authentication
2. Admin - Users
2. Admin - Vendors  ← Same prefix groups them
```

---

### Method 2: Hierarchical Numbering

**More granular control:**

```python
app.include_router(auth_customer_router, tags=["1.1. Auth - Customer"])
app.include_router(auth_vendor_router, tags=["1.2. Auth - Vendor"])
app.include_router(auth_admin_router, tags=["1.3. Auth - Admin"])

app.include_router(users_router, tags=["2.1. Admin - Users"])
app.include_router(vendors_router, tags=["2.2. Admin - Vendors"])
app.include_router(rbac_router, tags=["2.3. Admin - RBAC"])
```

**Pros:** Fine-grained ordering  
**Cons:** More verbose, harder to maintain

---

### Method 3: Emoji Prefix (Visual)

```python
app.include_router(auth_router, tags=["🔐 Authentication"])
app.include_router(admin_router, tags=["👑 Platform Admin"])
app.include_router(vendor_router, tags=["🏢 Vendor Operations"])
app.include_router(customer_router, tags=["👤 Customer"])
app.include_router(public_router, tags=["🌐 Public APIs"])
```

**Pros:** Visually appealing, easy to scan  
**Cons:** Emoji sorting is unpredictable

---

### Method 4: Keep Current Structure (Recommended)

**Current approach is already good:**

```python
# Already well-organized by role:
"AUTH - CUSTOMER"
"AUTH - ADMIN"
"ADMIN - USERS"
"ADMIN - PRODUCTS"
"VENDOR - PRODUCTS"
"CUSTOMER - CART"
"PUBLIC - PRODUCTS"
```

**Why it works:**
- Clear role-based grouping
- Consistent naming convention
- Easy to understand
- Industry standard pattern

**Minor improvement - enforce ordering in code:**

```python
# In router_config.py, document the order:
"""
Router Registration Order (appears in Swagger):
1. Authentication (all roles)
2. Platform Admin operations
3. Vendor operations
4. Customer operations
5. Public APIs
6. System utilities
"""
```

---

## 🎨 Customizing Tag Metadata

### Update `core/openapi_config.py`

**If you want numbered tags:**

```python
OPENAPI_TAGS = [
    # Authentication (appears first)
    {
        "name": "1. Authentication",
        "description": "Login, register, token management",
    },
    {
        "name": "1.1. Customer Auth",
        "description": "Customer authentication endpoints",
    },
    {
        "name": "1.2. Vendor Auth",
        "description": "Vendor authentication endpoints",
    },
    
    # Platform Admin (appears second)
    {
        "name": "2. Platform Admin",
        "description": "Platform administration and management",
    },
    {
        "name": "2.1. User Management",
        "description": "CRUD operations for users",
    },
    {
        "name": "2.2. Vendor Management",
        "description": "Vendor approval and configuration",
    },
    
    # Continue pattern...
]
```

**Then update router tags:**

```python
# router_config.py
app.include_router(
    auth_router,
    tags=["1. Authentication"],  # Match OPENAPI_TAGS name
)

app.include_router(
    users_router,
    tags=["2.1. User Management"],
)
```

---

## 🎯 Recommended Ordering Strategy

### Our Recommendation: Keep Current + Document Order

**Why:**
1. Current tags are clear and professional
2. Role-based grouping is intuitive
3. No need for numbered prefixes (clutter)
4. Alphabetical sort naturally groups related tags

**Enhancement:**
```python
# In router_config.py - add comments documenting order

def register_routers(app: FastAPI):
    """
    Register routers in logical order for Swagger UI.
    
    Display Order (alphabetical by tag name):
    1. AUTH - * (Authentication endpoints)
    2. ADMIN - * (Platform administration)
    3. VENDOR - * (Vendor operations)
    4. CUSTOMER - * (Customer operations)
    5. PUBLIC - * (Public APIs)
    6. SYSTEM - * (System utilities)
    """
```

**Result:** Clear organization without numbered clutter

---

## 📋 Per-Endpoint Tag Override

### Granular Control

Some routers have mixed endpoints (admin + public):

```python
# vendors/routes.py

@router.post("/apply", tags=["PUBLIC - VENDORS"])
async def apply_as_vendor(...):
    """Public vendor application."""
    ...

@router.get("/", tags=["ADMIN - VENDORS"])
async def list_all_vendors(...):
    """Admin: List all vendors."""
    ...

@router.patch("/{vendor_id}", tags=["ADMIN - VENDORS"])
async def update_vendor(...):
    """Admin: Update vendor."""
    ...
```

**Benefits:**
- Same router, different tags per endpoint
- Precise Swagger organization
- Clear access control indication

---

## 🔍 Swagger UI Customization

### Hide Deprecated Endpoints

```python
app.include_router(
    deprecated_router,
    deprecated=True,  # ← Shows "Deprecated" badge in Swagger
    tags=["SYSTEM - DEPRECATED"],
)
```

### Custom Operation IDs

```python
@router.get("/products/{id}", operation_id="getProductById")
async def get_product(id: int):
    ...

# Swagger UI uses operation_id for client generation
# Default: "get_product_products__id__get" (ugly)
# Custom: "getProductById" (clean)
```

### Response Examples

```python
@router.get(
    "/products/{id}",
    responses={
        200: {
            "description": "Product found",
            "content": {
                "application/json": {
                    "example": {
                        "id": 123,
                        "name": "Gift Box",
                        "price": 29.99
                    }
                }
            }
        }
    }
)
```

---

## 🎨 Enhanced Swagger Configuration

### Add Servers

```python
# main.py
app = FastAPI(
    ...
    servers=[
        {"url": "https://api.biggift.com", "description": "Production"},
        {"url": "https://staging-api.biggift.com", "description": "Staging"},
        {"url": "http://localhost:8000", "description": "Development"},
    ]
)
```

**Benefit:** Users can switch environments in Swagger UI

### Add Security Schemes

```python
# Automatically defined by FastAPI with OAuth2PasswordBearer
# Shows "Authorize" button in Swagger UI

from fastapi.security import HTTPBearer

security = HTTPBearer()

@router.get("/protected", dependencies=[Depends(security)])
async def protected_endpoint():
    ...
```

---

## 🧑‍💻 Developer Experience

### Quick Navigation

**Current Tag Structure:** Clear role-based prefixes

- `AUTH -*` ← All authentication
- `ADMIN -*` ← All admin operations  
- `VENDOR -*` ← All vendor operations
- `CUSTOMER -*` ← All customer operations
- `PUBLIC -*` ← All public APIs

**Navigation Pattern:**
1. New developer opens Swagger UI
2. Sees clear role-based grouping
3. Finds relevant section immediately
4. Understands access control from tag name

**Conclusion:** Current structure is already excellent!

---

## ✅ Implementation Decision

### Chosen Approach: Keep Current Tag Structure

**Rationale:**
1. ✅ Already well-organized
2. ✅ Clear role-based grouping
3. ✅ No numbered clutter
4. ✅ Alphabetical sort groups related tags naturally
5. ✅ Consistent with industry best practices

**Enhancement Applied:**
- ✅ Documented ordering in `router_config.py`
- ✅ Grouped routers by domain in registration
- ✅ Added comments explaining organization

---

## 🎯 Optional: Numbered Tags Configuration

**If you want to implement numbered tags anyway:**

### Step 1: Update OPENAPI_TAGS

```python
# core/openapi_config.py

OPENAPI_TAGS = [
    {
        "name": "1. Authentication",
        "description": "Authentication and authorization endpoints",
    },
    {
        "name": "2. Admin - Users",
        "description": "Platform user management",
    },
    {
        "name": "2. Admin - Vendors",
        "description": "Vendor management and approval",
    },
    # ... continue pattern
]
```

### Step 2: Update Router Tags

```python
# core/router_config.py

app.include_router(
    auth_router,
    prefix=f"{settings.API_V1_STR}/auth",
    tags=["1. Authentication"],  # ← Numbered
)

app.include_router(
    users_router,
    prefix=f"{settings.API_V1_STR}/users",
    tags=["2. Admin - Users"],  # ← Numbered
)
```

### Step 3: Update Individual Route Tags

```python
# auth/routes.py

@router.post("/register", tags=["1. Authentication"])  # Override router-level tags
async def register(...):
    ...

@router.post("/login", tags=["1. Authentication"])
async def login(...):
    ...
```

**Result:** Swagger UI displays in numerical order

---

## 🎓 Best Practices

### Tag Naming Conventions

**Format:** `[Level]. [Role] - [Module]`

**Examples:**
- `1. Authentication` (Top level)
- `2. Admin - Users` (Role + Module)
- `3.1. Vendor - Products` (Hierarchical)

### Tag Descriptions

```python
{
    "name": "1. Authentication",
    "description": """
    **Authentication endpoints for all user roles.**
    
    Includes:
    - Customer registration and login
    - Vendor authentication
    - Admin authentication
    - Token refresh
    - Password reset
    """,
}
```

**Keep it:**
- ✅ Concise (3-5 lines)
- ✅ Action-oriented
- ✅ Include key endpoints
- ❌ Not a novel (no 50-line descriptions)

---

## 📖 Swagger UI Features

### Authorize Button

```python
# Automatically appears when using security dependencies

from fastapi.security import HTTPBearer

security = HTTPBearer()

@router.get("/private", dependencies=[Depends(security)])
async def private_endpoint():
    ...
```

**User Experience:**
1. User clicks "Authorize" button
2. Enters JWT token
3. Token auto-included in all "Try it out" requests

### Try It Out

Make "Try it out" examples useful:

```python
class LoginRequest(BaseModel):
    email: str
    password: str
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "email": "demo@example.com",
                "password": "Demo1234!",
            }
        }
    )
```

### Response Examples

```python
@router.post(
    "/login",
    responses={
        200: {
            "description": "Login successful",
            "content": {
                "application/json": {
                    "example": {
                        "access_token": "eyJhbG...",
                        "token_type": "bearer",
                        "user": {"id": 1, "email": "user@example.com"}
                    }
                }
            }
        },
        401: {
            "description": "Invalid credentials",
            "content": {
                "application/json": {
                    "example": {
                        "error": "Invalid credentials",
                        "status_code": 401
                    }
                }
            }
        }
    }
)
```

---

## 🚀 Deployment

### No Changes Needed for Current Structure

The existing tag structure is production-ready:
- ✅ Clear
- ✅ Organized
- ✅ Professional
- ✅ Consistent

**Just ensure:**
- Routers registered in logical order (already done in `router_config.py`)
- Tags match `OPENAPI_TAGS` definitions
- Deprecated endpoints marked properly

---

## 🎯 Summary

**Current Tag Structure:** ✅ **EXCELLENT** - No changes needed

**Routers Organized:** ✅ **YES** - Logical grouping in `router_config.py`

**Swagger Performance:** ✅ **OPTIMIZED** - Lazy imports + disabled in production

**Recommendation:** Keep current tag structure, focus on performance optimizations

**Optional Enhancement:** Add numbered prefixes if stakeholders request visual ordering

---

## 📚 Reference

### Tag Structure Reference

```python
# Current (Recommended)
"AUTH - CUSTOMER"          # Clear, professional
"ADMIN - USERS"            # Consistent pattern
"VENDOR - PRODUCTS"        # Role-based grouping
"CUSTOMER - CART"          # Self-documenting
"PUBLIC - PRODUCTS"        # Access level clear

# Alternative (If Needed)
"1. Authentication"        # Simple numbering
"2.1. Admin - Users"       # Hierarchical
"3. Vendor - Products"     # Mixed approach
```

### Router Order Reference

```python
# Recommended registration order (in router_config.py):
1. Authentication routers
2. Platform admin routers (users, vendors, RBAC, settings)
3. Content & analytics routers
4. Product management routers (admin, vendor, public)
5. Order management routers (cart, checkout, admin)
6. Customer operation routers (profile, wallet, wishlist)
7. Public API routers (catalog, content)
8. System utility routers (search, health, webhooks)
```

**Result:** Logical flow from authentication → admin → operations → public

---

**Decision:** ✅ Keep current tag structure (no numbered prefixes needed)  
**Reason:** Already well-organized and professional  
**Focus:** Implement performance optimizations instead
