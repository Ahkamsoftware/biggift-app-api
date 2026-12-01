"""
Order RBAC Permissions

Define permissions for order management operations.
"""

# Order permissions
ORDER_CREATE = "order:create"
ORDER_VIEW_OWN = "order:view:own"
ORDER_VIEW_VENDOR = "order:view:vendor"
ORDER_VIEW_ALL = "order:view:all"
ORDER_CANCEL_OWN = "order:cancel:own"
ORDER_CANCEL_ANY = "order:cancel:any"

# Customization permissions
CUSTOMIZATION_APPROVE = "customization:approve"
CUSTOMIZATION_REJECT = "customization:reject"

# Delivery permissions
DELIVERY_EXTEND = "delivery:extend"
DELIVERY_UPDATE_STATUS = "delivery:update_status"

# Refund permissions
REFUND_PROCESS = "refund:process"
REFUND_APPROVE = "refund:approve"

# Order state permissions
ORDER_TRANSITION_STATE = "order:transition:state"
ORDER_VIEW_HISTORY = "order:view:history"


# Permission sets by role
NORMAL_USER_ORDER_PERMISSIONS = [
    ORDER_CREATE,
    ORDER_VIEW_OWN,
    ORDER_CANCEL_OWN,
]

VENDOR_EMPLOYEE_ORDER_PERMISSIONS = [
    ORDER_CREATE,
    ORDER_VIEW_OWN,
    ORDER_CANCEL_OWN,
]

VENDOR_ADMIN_ORDER_PERMISSIONS = [
    ORDER_VIEW_VENDOR,
    CUSTOMIZATION_APPROVE,
    CUSTOMIZATION_REJECT,
    DELIVERY_EXTEND,
    DELIVERY_UPDATE_STATUS,
    ORDER_VIEW_HISTORY,
]

ADMIN_ORDER_PERMISSIONS = [
    ORDER_VIEW_ALL,
    ORDER_CANCEL_ANY,
    CUSTOMIZATION_APPROVE,
    CUSTOMIZATION_REJECT,
    DELIVERY_EXTEND,
    DELIVERY_UPDATE_STATUS,
    REFUND_PROCESS,
    REFUND_APPROVE,
    ORDER_TRANSITION_STATE,
    ORDER_VIEW_HISTORY,
]
