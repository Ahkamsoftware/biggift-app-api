from typing import List, Set
from app.users.enums import UserType
from app.core import permissions as perm


class DashboardRBAC:
    @staticmethod
    def get_allowed_widgets(user_role: UserType, user_permissions: Set[str]) -> List[str]:
        """
        Determine which dashboard widgets are allowed for the user.
        """
        allowed = []

        if user_role == UserType.SUPER_ADMIN:
            return ["metrics", "pending_tasks", "recent_activities", "top_products"]

        if user_role == UserType.ADMIN:
            if perm.DASHBOARD_VIEW_METRICS in user_permissions:
                allowed.append("metrics")
            if perm.DASHBOARD_VIEW_TASKS in user_permissions:
                allowed.append("pending_tasks")
            if perm.DASHBOARD_VIEW_ACTIVITIES in user_permissions:
                allowed.append("recent_activities")
            if perm.DASHBOARD_VIEW_PRODUCTS in user_permissions:
                allowed.append("top_products")
            return allowed

        if user_role == UserType.VENDOR_ADMIN:
            # Vendor Admin gets metrics, top products, tasks, and recent activities
            return ["metrics", "top_products", "recent_activities", "pending_tasks"]

        if user_role == UserType.VENDOR_EMPLOYEE:
            # Vendor User gets limited: just top products
            return ["top_products"]

        # NORMAL_USER has no dashboard access
        return []

    @staticmethod
    def is_dashboard_allowed(user_role: UserType) -> bool:
        return user_role != UserType.NORMAL_USER
