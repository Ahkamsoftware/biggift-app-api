from datetime import datetime
from typing import Optional
from decimal import Decimal
from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession
from app.users.models import User
from app.users.enums import UserType, UserStatus
from app.core.pagination import PaginatedParams, paginate_query


from fastapi import HTTPException, status
from app.auth.schemas import AdminUserCreate, UserUpdate, VendorEmployeeCreate
from app.core.security import get_password_hash
from app.profiles.models import AdminProfile, EmployeeProfile
from app.rbac.services import UserRoleService
from app.rbac.schemas import UserRoleAssign


class UserService:
    @staticmethod
    async def list_users(
        db: AsyncSession,
        params: PaginatedParams,
        user_type: Optional[UserType] = None,
        user_status: Optional[UserStatus] = None,
        role_id: Optional[int] = None,
    ) -> dict:
        """
        List all users with standardized pagination and filtering.
        """
        query = select(User)

        # Joins for filtering/search
        if role_id:
            print(f"DEBUG: Filtering by role_id={role_id}")
            from app.rbac.models import UserRole

            query = query.join(UserRole, User.id == UserRole.user_id).where(
                UserRole.role_id == role_id
            )
        else:
            print("DEBUG: No role_id filter provided")

        # Join profile for name search if needed
        if params.search:
            # We assume AdminProfile for now as this is mostly for admin listing
            query = query.outerjoin(AdminProfile, User.id == AdminProfile.user_id)

        if user_type:
            query = query.where(User.user_type == user_type)
        if user_status:
            query = query.where(User.status == user_status)

        # Custom search fields implementation to include joined profile name
        search_fields = ["email"]
        if params.search:
            from sqlalchemy import or_

            # Basic email search
            conditions = [User.email.ilike(f"%{params.search}%")]
            # Add name search if joined
            conditions.append(AdminProfile.display_name.ilike(f"%{params.search}%"))
            query = query.where(or_(*conditions))

            # Reset params.search to None so paginate_query doesn't try to apply it again on just User model
            # But paginate_query expects the params object.
            # We can pass empty search_fields to paginate_query to skip its default search logic
            result = await paginate_query(
                db=db, query=query, model=User, params=params, search_fields=[]
            )
        else:
            result = await paginate_query(
                db=db, query=query, model=User, params=params, search_fields=["email"]
            )

        # Post-process to inject company_name safely without lazy-loading issues
        user_ids = [user.id for user in result.get("items", [])]
        
        vendor_ids_by_user = {}
        if user_ids:
            from app.profiles.models import VendorProfile, EmployeeProfile
            
            vp_res = await db.execute(select(VendorProfile.user_id, VendorProfile.vendor_id).where(VendorProfile.user_id.in_(user_ids)))
            for uid, vid in vp_res.all():
                vendor_ids_by_user[uid] = vid
                
            ep_res = await db.execute(select(EmployeeProfile.user_id, EmployeeProfile.vendor_id).where(EmployeeProfile.user_id.in_(user_ids)))
            for uid, vid in ep_res.all():
                vendor_ids_by_user[uid] = vid

        vendor_ids = set(vendor_ids_by_user.values())
        vendor_map = {}
        if vendor_ids:
            from app.vendors.models import Vendor
            v_res = await db.execute(select(Vendor.id, Vendor.company_name).where(Vendor.id.in_(vendor_ids)))
            vendor_map = {row[0]: row[1] for row in v_res.all()}

        for user in result.get("items", []):
            if user.id in vendor_ids_by_user:
                vid = vendor_ids_by_user[user.id]
                user.company_name = vendor_map.get(vid, "Vendor")
            elif user.user_type.value in ["SUPER_ADMIN", "ADMIN"]:
                user.company_name = "BigGift"
            elif user.user_type.value in ["NORMAL_USER"]:
                user.company_name = "-"
            else:
                user.company_name = "Vendor"

        return result

    @staticmethod
    async def get_user_by_id(db: AsyncSession, user_id: int) -> Optional[User]:
        """
        Get a specific user by ID.
        """
        stmt = select(User).where(User.id == user_id)
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    @staticmethod
    async def list_vendor_employees(
        db: AsyncSession,
        vendor_id: int,
        params: PaginatedParams,
        user_status: Optional[UserStatus] = None,
        min_points_spent: Optional[Decimal] = None,
        last_activity_before: Optional[datetime] = None,
        last_activity_after: Optional[datetime] = None,
    ) -> dict:
        """
        List employees for a specific vendor with pagination.

        Args:
            db: Database session
            vendor_id: Vendor ID to filter employees
            params: Pagination parameters
            status: Optional status filter

        Returns:
            Paginated response with employee users
        """
        from sqlalchemy.orm import selectinload
        from app.rbac.models import UserRole, Role
        from app.wallets.models import Wallet, WalletType
        from app.orders.models import Order
        from sqlalchemy import func, outerjoin

        # Base query
        query = (
            select(User)
            .join(EmployeeProfile, User.id == EmployeeProfile.user_id)
            .where(
                and_(
                    EmployeeProfile.vendor_id == vendor_id,
                    User.user_type == UserType.VENDOR_EMPLOYEE,
                )
            )
            .options(
                selectinload(User.employee_profile),
                selectinload(User.roles),
            )
        )

        if user_status:
            query = query.where(User.status == user_status)

        if last_activity_before:
            query = query.where(User.last_login_at <= last_activity_before)
        if last_activity_after:
            query = query.where(User.last_login_at >= last_activity_after)

        if min_points_spent:
            from app.orders.models import Order
            spent_subquery = (
                select(Order.user_id)
                .where(Order.status != "CANCELLED")
                .group_by(Order.user_id)
                .having(func.sum(Order.total_amount) >= min_points_spent)
                .scalar_subquery()
            )
            query = query.where(User.id.in_(spent_subquery))

        # Handle search
        if params.search:
            from sqlalchemy import or_

            conditions = [
                User.email.ilike(f"%{params.search}%"),
                EmployeeProfile.full_name.ilike(f"%{params.search}%"),
            ]
            query = query.where(or_(*conditions))

        # Standard pagination
        result_pkg = await paginate_query(
            db=db, query=query, model=User, params=params, search_fields=[]
        )

        # Post-process to inject balance and spent (Batch fetching for performance)
        user_ids = [u.id for u in result_pkg["items"]]
        if user_ids:
            # Batch fetch wallets
            from app.wallets.enums import WalletType
            wallets_res = await db.execute(
                select(Wallet, EmployeeProfile.user_id)
                .join(EmployeeProfile, Wallet.employee_id == EmployeeProfile.id)
                .where(
                    and_(
                        EmployeeProfile.user_id.in_(user_ids),
                        Wallet.wallet_type == WalletType.EMPLOYEE,
                    )
                )
            )
            wallet_map = {user_id: w for w, user_id in wallets_res.all()}

            # Batch fetch spent (Cancelled orders excluded)
            spent_res = await db.execute(
                select(Order.user_id, func.sum(Order.total_amount))
                .where(and_(Order.user_id.in_(user_ids), Order.status != "CANCELLED"))
                .group_by(Order.user_id)
            )
            spent_map = {row[0]: row[1] for row in spent_res.all()}

            for user in result_pkg["items"]:
                if user.employee_profile:
                    # Injected balance from denormalized field if exists, else fallback
                    wallet = wallet_map.get(user.id)
                    user.employee_profile.current_balance = (
                        getattr(wallet, "balance", Decimal("0.00"))
                        if wallet
                        else Decimal("0.00")
                    )
                    user.employee_profile.total_spent = spent_map.get(
                        user.id, Decimal("0.00")
                    )

        return result_pkg

    @staticmethod
    async def create_admin_user(
        db: AsyncSession, user_in: AdminUserCreate, creator_id: int
    ) -> User:
        """
        Create a new admin user and assign roles/modules.
        """
        # Check if email exists
        result = await db.execute(select(User).where(User.email == user_in.email))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Account already exists",
            )

        user = User(
            email=user_in.email,
            password_hash=get_password_hash(user_in.password),
            user_type=UserType.SUPER_ADMIN if user_in.is_superuser else UserType.ADMIN,
            is_superuser=user_in.is_superuser,
            status=UserStatus.ACTIVE,
            permissions_version=1,
        )
        db.add(user)
        await db.flush()

        # Create admin profile
        profile = AdminProfile(
            user_id=user.id,
            display_name=user_in.full_name,
        )
        db.add(profile)

        # 2. Assign Roles if any
        for role_id in user_in.role_ids:
            await UserRoleService.assign_role(
                db, user.id, UserRoleAssign(role_id=role_id), assigned_by_id=creator_id
            )

        # 3. Assign Modules if any
        if user_in.module_names:
            await UserRoleService.assign_modules_to_user(
                db, user.id, user_in.module_names, assigned_by_id=creator_id
            )

        await db.commit()
        await db.refresh(user)
        return user

    @staticmethod
    async def update_user(
        db: AsyncSession, user_id: int, user_in: "UserUpdate", updater_id: int
    ) -> User:
        """
        Update a user and their roles.
        """
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
            )

        if user_in.email is not None:
            # Check if email exists
            email_check = await db.execute(
                select(User).where(
                    and_(User.email == user_in.email, User.id != user_id)
                )
            )
            if email_check.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already in use",
                )
            user.email = user_in.email

        if user_in.status is not None:
            user.status = user_in.status

        if user_in.password is not None:
            user.password_hash = get_password_hash(user_in.password)

        if user_in.full_name is not None:
            # Update profile display name
            result = await db.execute(
                select(AdminProfile).where(AdminProfile.user_id == user_id)
            )
            profile = result.scalar_one_or_none()
            if profile:
                profile.display_name = user_in.full_name

        if user_in.role_ids is not None:
            # 1. Get current roles
            from app.rbac.models import UserRole

            current_roles_result = await db.execute(
                select(UserRole).where(UserRole.user_id == user_id)
            )
            current_roles = current_roles_result.scalars().all()

            # 2. Identify roles to remove
            target_role_ids = set(user_in.role_ids)
            for ur in current_roles:
                if ur.role_id not in target_role_ids:
                    await db.delete(ur)

            # 3. Identify roles to add
            current_role_ids = {ur.role_id for ur in current_roles}
            to_add = target_role_ids - current_role_ids
            for rid in to_add:
                await UserRoleService.assign_role(
                    db, user.id, UserRoleAssign(role_id=rid), assigned_by_id=updater_id
                )

        user.permissions_version += 1
        await db.commit()
        await db.refresh(user)
        return user

    @staticmethod
    async def delete_user(db: AsyncSession, user_id: int) -> bool:
        """
        Soft delete user.
        """
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
            )

        user.status = UserStatus.INACTIVE
        await db.commit()
        return True

    @staticmethod
    async def create_vendor_employee(
        db: AsyncSession, user_in: VendorEmployeeCreate, send_invite: bool = True
    ) -> User:
        """
        Create a vendor employee user and profile.

        Supports two flows:
        1. Direct password: If password provided, activates immediately
        2. Invite-based: If no password, creates with INVITE_SENT status and generates token

        Args:
            db: Database session
            user_in: Employee creation data
            send_invite: If True and no password, send invite email (default: True)

        Returns:
            User: Created user record
        """
        # Check if email exists
        result = await db.execute(select(User).where(User.email == user_in.email))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Email already exists"
            )

        # Determine status and password hash
        generated_password = None
        if user_in.password:
            # Direct password flow - activate immediately
            password_hash = get_password_hash(user_in.password)
            user_status = UserStatus.ACTIVE
        else:
            # Auto-generate password flow
            import secrets
            import string
            generated_password = ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(12))
            password_hash = get_password_hash(generated_password)
            user_status = UserStatus.ACTIVE

        user = User(
            email=user_in.email,
            password_hash=password_hash,
            user_type=UserType.VENDOR_EMPLOYEE,
            status=user_status,
        )
        if generated_password:
            user.temp_password = generated_password  # Store temporarily to send in email
        db.add(user)
        await db.flush()

        # Resolve manager_id from manager_email if provided
        if not user_in.manager_id and user_in.manager_email:
            # Look up manager by email
            manager_stmt = (
                select(User.id)
                .join(EmployeeProfile, User.id == EmployeeProfile.user_id)
                .where(
                    and_(
                        User.email == user_in.manager_email,
                        EmployeeProfile.vendor_id == user_in.vendor_id,
                    )
                )
            )
            # Also allow vendor admin to be a manager even if they don't have an employee profile
            # So check for VendorProfile too
            from app.profiles.models import VendorProfile
            manager_admin_stmt = (
                select(User.id)
                .join(VendorProfile, User.id == VendorProfile.user_id)
                .where(
                    and_(
                        User.email == user_in.manager_email,
                        VendorProfile.vendor_id == user_in.vendor_id,
                    )
                )
            )
            
            # Check for employee first
            manager_res = await db.execute(manager_stmt)
            manager_id = manager_res.scalar_one_or_none()
            
            if not manager_id:
                # Check for vendor admin
                admin_res = await db.execute(manager_admin_stmt)
                manager_id = admin_res.scalar_one_or_none()
                
            if manager_id:
                user_in.manager_id = manager_id

        # Create employee profile
        profile = EmployeeProfile(
            user_id=user.id,
            vendor_id=user_in.vendor_id,
            full_name=user_in.full_name,
            employee_id=user_in.employee_id,
            department=user_in.department,
            job_title=user_in.job_title,
            phone_number=user_in.phone_number,
            manager_id=user_in.manager_id,
        )
        db.add(profile)

        await db.commit()
        await db.refresh(user)


        return user

    @staticmethod
    async def get_employee_detail(
        db: AsyncSession, employee_id: int, vendor_id: int
    ) -> Optional[dict]:
        """
        Get consolidated employee detail view.
        """
        from sqlalchemy.orm import selectinload
        from app.wallets.models import Wallet, WalletType
        from app.wallets.ledger import LedgerEntry
        from app.wallets.enums import TransactionType
        from sqlalchemy import func

        # 1. Fetch User and EmployeeProfile
        stmt = (
            select(User)
            .join(EmployeeProfile, User.id == EmployeeProfile.user_id)
            .where(
                and_(
                    User.id == employee_id,
                    EmployeeProfile.vendor_id == vendor_id,
                )
            )
            .options(selectinload(User.employee_profile))
        )
        result = await db.execute(stmt)
        user = result.scalar_one_or_none()

        if not user or not user.employee_profile:
            return None

        # 2. Fetch Wallet Balance
        # Wallet.employee_id references employee_profiles.id (not users.id).
        wallet_stmt = select(Wallet).where(
            and_(
                Wallet.employee_id == user.employee_profile.id,
                Wallet.wallet_type == WalletType.EMPLOYEE,
            )
        )
        wallet_result = await db.execute(wallet_stmt)
        wallet = wallet_result.scalar_one_or_none()

        current_balance = Decimal("0.00")
        total_points_allocated = Decimal("0.00")

        if wallet:
            current_balance = getattr(wallet, "balance", Decimal("0.00"))

            # Calculate total points ever allocated (all CREDITS)
            alloc_stmt = select(func.sum(LedgerEntry.amount)).where(
                and_(
                    LedgerEntry.wallet_id == wallet.id,
                    LedgerEntry.type == TransactionType.CREDIT,
                )
            )
            tot_alloc = await db.execute(alloc_stmt)
            total_points_allocated = tot_alloc.scalar() or Decimal("0.00")

        # 3. Fetch Recent Orders (Summary)
        from app.orders.models import Order

        orders_stmt = (
            select(Order)
            .where(Order.user_id == employee_id)
            .order_by(Order.created_at.desc())
            .limit(5)
        )
        orders_result = await db.execute(orders_stmt)
        recent_orders = []
        total_spent = Decimal("0.00")

        for order in orders_result.scalars().all():
            recent_orders.append(
                {
                    "id": order.id,
                    "order_number": order.order_number,
                    "total_amount": float(order.total_amount),
                    "status": order.status.value,
                    "created_at": order.created_at.isoformat(),
                }
            )

        # Total Spent calculation
        spent_stmt = select(func.sum(Order.total_amount)).where(
            and_(Order.user_id == employee_id, Order.status != "CANCELLED")
        )
        tot_spent_res = await db.execute(spent_stmt)
        total_spent = tot_spent_res.scalar() or Decimal("0.00")

        return {
            "id": user.id,
            "email": user.email,
            "full_name": user.employee_profile.full_name,
            "status": user.status.value,
            "user_type": user.user_type.value,
            "department": user.employee_profile.department,
            "job_title": user.employee_profile.job_title,
            "employee_id": user.employee_profile.employee_id,
            "work_location": user.employee_profile.work_location,
            "current_balance": current_balance,
            "total_points_allocated": total_points_allocated,
            "total_spent": total_spent,
            "recent_orders": recent_orders,
        }
    @staticmethod
    async def get_all_vendor_employees_with_profiles(
        db: AsyncSession,
        vendor_id: int,
    ):
        """
        Fetch all employees for a vendor with their profiles for export.
        """
        from app.profiles.models import EmployeeProfile

        stmt = (
            select(User, EmployeeProfile)
            .join(EmployeeProfile, User.id == EmployeeProfile.user_id)
            .where(EmployeeProfile.vendor_id == vendor_id)
        )
        result = await db.execute(stmt)
        return result.all()
