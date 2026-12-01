# ADMIN - USERS API Documentation

**Platform-wide user and account management.**  
These endpoints are typically restricted to users with `SUPER_ADMIN` or similarly elevated roles. All requests must include a valid `Authorization: Bearer <token>` header.

---

## 1. Create Sub-Admin User
**Endpoint:** `POST /api/v1/admin/users`
**Description:** Creates a new sub-admin or platform administrator account. By default, an invite email is triggered.

### Request Body
```json
{
  "email": "john.admin@platform.com",
  "first_name": "John",
  "last_name": "Doe",
  "role": "SUB_ADMIN",
  "phone_number": "+19876543210",
  "permissions": ["manage_users", "view_analytics"],
  "send_invite": true
}
```

### Response (201 Created)
```json
{
  "status": "success",
  "message": "Sub-admin user created successfully",
  "data": {
    "id": "usr_9a8b7c6d5e4f",
    "email": "john.admin@platform.com",
    "first_name": "John",
    "last_name": "Doe",
    "role": "SUB_ADMIN",
    "is_active": true,
    "created_at": "2026-03-27T10:00:00Z"
  }
}
```

---

## 2. List All Platform Users
**Endpoint:** `GET /api/v1/admin/users`
**Description:** Returns a paginated list of all users on the platform. Can filter by role, status, and search query.

### Query Parameters
- `page` (int) default: 1
- `size` (int) default: 50
- `role` (string) filter by role (e.g., `CUSTOMER`, `SUB_ADMIN`)
- `status` (string) `active` or `inactive`
- `search` (string) search by name or email

### Request
```http
GET /api/v1/admin/users?page=1&size=20&role=SUB_ADMIN
```

### Response (200 OK)
```json
{
  "status": "success",
  "data": {
    "items": [
      {
        "id": "usr_9a8b7c6d5e4f",
        "email": "john.admin@platform.com",
        "first_name": "John",
        "last_name": "Doe",
        "role": "SUB_ADMIN",
        "is_active": true,
        "last_login": "2026-03-25T14:30:22Z"
      }
    ],
    "total": 15,
    "page": 1,
    "size": 20,
    "total_pages": 1
  }
}
```

---

## 3. Get User
**Endpoint:** `GET /api/v1/admin/users/{user_id}`
**Description:** Retrieves detailed information for a specific platform user.

### Response (200 OK)
```json
{
  "status": "success",
  "data": {
    "id": "usr_9a8b7c6d5e4f",
    "email": "john.admin@platform.com",
    "first_name": "John",
    "last_name": "Doe",
    "phone_number": "+19876543210",
    "role": "SUB_ADMIN",
    "permissions": ["manage_users", "view_analytics"],
    "is_active": true,
    "created_at": "2026-03-27T10:00:00Z",
    "last_login": "2026-03-27T11:00:00Z"
  }
}
```

---

## 4. Update User
**Endpoint:** `PATCH /api/v1/admin/users/{user_id}`
**Description:** Updates specific fields for a platform user.

### Request Body
```json
{
  "first_name": "Jonathan",
  "is_active": false,
  "permissions": ["view_analytics"]
}
```

### Response (200 OK)
```json
{
  "status": "success",
  "message": "User updated successfully",
  "data": {
    "id": "usr_9a8b7c6d5e4f",
    "email": "john.admin@platform.com",
    "first_name": "Jonathan",
    "last_name": "Doe",
    "role": "SUB_ADMIN",
    "permissions": ["view_analytics"],
    "is_active": false,
    "updated_at": "2026-03-27T12:00:00Z"
  }
}
```

---

## 5. Delete User
**Endpoint:** `DELETE /api/v1/admin/users/{user_id}`
**Description:** Hard deletes or soft deletes a user from the platform based on system rules.

### Response (200 OK)
```json
{
  "status": "success",
  "message": "User deleted successfully"
}
```

---

## 6. Create Vendor Employee
**Endpoint:** `POST /api/v1/admin/users/employees`
**Description:** Creates a single vendor employee account and sends a setup invite.

### Request Body
```json
{
  "vendor_id": "vnd_123456",
  "email": "jane.employee@vendor.com",
  "first_name": "Jane",
  "last_name": "Smith",
  "job_title": "Sales Associate",
  "store_id": "str_889900"
}
```

### Response (201 Created)
```json
{
  "status": "success",
  "message": "Vendor employee created and invite sent",
  "data": {
    "id": "emp_11223344",
    "vendor_id": "vnd_123456",
    "email": "jane.employee@vendor.com",
    "first_name": "Jane",
    "last_name": "Smith",
    "role": "VENDOR_EMPLOYEE",
    "invite_status": "PENDING"
  }
}
```

---

## 7. List Vendor Employees
**Endpoint:** `GET /api/v1/admin/users/employees`
**Description:** Lists all vendor employees across the platform (or scoped by vendor filter).

### Query Parameters
- `vendor_id` (string) Optional filter by vendor
- `store_id` (string) Optional filter by store
- `status` (string) e.g., `ACTIVE`, `PENDING_INVITE`
- Pagination params (`page`, `size`)

### Response (200 OK)
```json
{
  "status": "success",
  "data": {
    "items": [
      {
        "id": "emp_11223344",
        "vendor_id": "vnd_123456",
        "vendor_name": "Acme Corp Bakery",
        "email": "jane.employee@vendor.com",
        "first_name": "Jane",
        "last_name": "Smith",
        "role": "VENDOR_EMPLOYEE",
        "invite_status": "PENDING"
      }
    ],
    "total": 120,
    "page": 1,
    "size": 50
  }
}
```

---

## 8. Bulk Upload Employees
**Endpoint:** `POST /api/v1/admin/users/employees/bulk`
**Description:** Uploads a CSV/Excel file to bulk create vendor employees.

### Request Body (**Multipart/Form-Data**)
- `file`: (binary CSV or XLSX file)
- `vendor_id`: `vnd_123456`

### Response (202 Accepted)
```json
{
  "status": "success",
  "message": "Bulk upload job started",
  "data": {
    "job_id": "job_blk_99887766",
    "status": "PROCESSING",
    "total_rows_detected": 45
  }
}
```

---

## 9. List Bulk Upload History
**Endpoint:** `GET /api/v1/admin/users/employees/bulk/history`
**Description:** Retrieves the status and history of bulk employee upload jobs.

### Response (200 OK)
```json
{
  "status": "success",
  "data": {
    "items": [
      {
        "job_id": "job_blk_99887766",
        "vendor_id": "vnd_123456",
        "vendor_name": "Acme Corp Bakery",
        "file_name": "employees_march_2026.csv",
        "status": "COMPLETED",
        "total_records": 45,
        "successful_records": 43,
        "failed_records": 2,
        "error_report_url": "https://storage.platform.com/errors/job_blk_99887766_errors.csv",
        "created_at": "2026-03-27T10:15:00Z"
      }
    ]
  }
}
```

---

## 10. Get Employee Detail View
**Endpoint:** `GET /api/v1/admin/users/employees/{employee_id}`
**Description:** Retrieves detailed profile and assignment information for a vendor employee.

### Response (200 OK)
```json
{
  "status": "success",
  "data": {
    "id": "emp_11223344",
    "vendor": {
      "id": "vnd_123456",
      "name": "Acme Corp Bakery"
    },
    "store": {
      "id": "str_889900",
      "name": "Downtown Branch"
    },
    "email": "jane.employee@vendor.com",
    "first_name": "Jane",
    "last_name": "Smith",
    "job_title": "Sales Associate",
    "role": "VENDOR_EMPLOYEE",
    "invite_status": "ACCEPTED",
    "last_login": "2026-03-26T09:00:00Z",
    "created_at": "2026-03-27T10:00:00Z"
  }
}
```

---

## 11. Setup Password Via Invite
**Endpoint:** `POST /api/v1/admin/users/employees/setup-password`
**Description:** Public endpoint used when the employee clicks the invite link in their email to set their initial password. Typically requires an invite token.

### Request Body
```json
{
  "invite_token": "eyJhbGciOiJIUzI... (JWT Invite Token)",
  "password": "NewStrongPassword123!",
  "password_confirm": "NewStrongPassword123!"
}
```

### Response (200 OK)
```json
{
  "status": "success",
  "message": "Password setup successfully. You can now login.",
  "data": {
    "employee_id": "emp_11223344",
    "email": "jane.employee@vendor.com"
  }
}
```

---

## 12. Resend Employee Invite
**Endpoint:** `POST /api/v1/admin/users/employees/{employee_id}/resend-invite`
**Description:** Manually triggers a new setup invite email to a vendor employee whose token expired or who lost the original email.

### Response (200 OK)
```json
{
  "status": "success",
  "message": "Invite email resent successfully to jane.employee@vendor.com"
}
```

---

## 13. Get Employee Import Template
**Endpoint:** `GET /api/v1/admin/users/template`
**Description:** Downloads a blank CSV/Excel template containing the exact headers required for bulk employee uploads.

### Response (200 OK)
**Headers:**
```http
Content-Type: text/csv
Content-Disposition: attachment; filename="employee_import_template.csv"
```
**Body:** *(Binary CSV Stream)*
```csv
first_name,last_name,email,phone_number,job_title,store_id
Jane,Doe,jane@example.com,+1234567890,Manager,str_123
```

---

## 14. Export Employees
**Endpoint:** `GET /api/v1/admin/users/export`
**Description:** Exports the list of vendor employees to a CSV/Excel file, optionally applying the same filters as the list endpoint.

### Query Parameters
- `vendor_id` (string) Optional
- `format` (string) `csv` or `xlsx`

### Response (200 OK)
**Headers:**
```http
Content-Type: text/csv
Content-Disposition: attachment; filename="employees_export_20260327.csv"
```
**Body:** *(Binary CSV Stream)*
```csv
id,vendor_id,first_name,last_name,email,role,status
emp_112,vnd_123,Jane,Smith,jane@vendor.com,VENDOR_EMPLOYEE,ACTIVE
```
