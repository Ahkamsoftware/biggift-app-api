# High Risk Models - BIGWISH Technical Audit

## 1. Financial Risk Models (Corruption/Fraud)
| Model Name | High Risk Factor | Mitigation Strategy |
| :--- | :--- | :--- |
| **Wallet** | Double spending, balance drift. | Optimistic locking (`version`), double-entry ledger. |
| **LedgerEntry** | Unauthorized credit/debit. | Field-level encryption for amounts, Append-only DB rules. |
| **OrderPaymentRefund**| Duplicate refunds. | Link to `razorpay_refund_id`, status check before processing. |

## 2. Security & Privacy Models (Data Leak)
| Model Name | High Risk Factor | Mitigation Strategy |
| :--- | :--- | :--- |
| **User** | Credential theft, Role escalation.| Bcrypt hashing, strict Pydantic exclusion on schemas. |
| **AuditLog** | Exposure of PII in logs. | Sanitize `extra_data` before logging, restricted Log access. |
| **Customization**| Storage of corporate IP (Logos).| Signed S3 URLs, short-lived access tokens. |

## 3. Workflow Critical Models (System Stall)
| Model Name | High Risk Factor | Mitigation Strategy |
| :--- | :--- | :--- |
| **CustomizationApproval**| Blocked production flow. | SLAs on approval, Auto-escalation notifications. |
| **OrderStateHistory**| Audit trail tampering. | Immutable records with system-generated timestamps. |
| **VisualProof** | Legal dispute regarding design.| SHA-256 Hashing of proof files at approval time. |

## 4. Multi-Tenant Critical Models (Resource Cross-Talk)
| Model Name | High Risk Factor | Mitigation Strategy |
| :--- | :--- | :--- |
| **Vendor** | Incorrect subscription overage. | Server-side quota validation on `EmployeeProfile` count. |
| **BrandingArea** | Unprintable design acceptance.| Server-side validation of dimensions and color count. |

## 5. Architectural Heatmap
*   **Most Volatile**: `Order`, `Customization` (High state change frequency).
*   **Most Static**: `Category`, `Permission` (Low change frequency, cached).
*   **Deepest Dependency**: `Vendor` (Affects all downstream data).
