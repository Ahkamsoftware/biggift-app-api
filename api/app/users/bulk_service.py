"""
Bulk Employee Upload Service

Service for processing CSV bulk employee uploads with enterprise-grade
features including validation, deduplication, batch processing,
email notifications, and detailed error reporting.
"""

import csv
import io
import time
import uuid
import logging
from datetime import datetime
from typing import List, Dict, Any, Tuple

from fastapi import HTTPException, status, UploadFile
from pydantic import ValidationError
from sqlalchemy import select, and_, update, delete
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.pagination import PaginatedParams

from app.users.models import User, BulkUploadBatch, EmployeeInvite
from app.users.enums import UserType, UserStatus
from app.users.bulk_schemas import (
    BulkEmployeeRow,
    BulkEmployeeError,
    BulkEmployeeSuccess,
    BulkUploadResponse,
)
from app.profiles.models import EmployeeProfile
from app.users.invite_service import InviteService

logger = logging.getLogger(__name__)


class BulkEmployeeService:
    """Service for bulk employee upload operations"""

    MAX_ROWS = 500
    BATCH_SIZE = 50  # Mini-batch size for transactions
    ALLOWED_EXTENSIONS = [".csv"]

    @staticmethod
    def validate_file_extension(filename: str) -> None:
        """Validate file extension"""
        if not any(
            filename.lower().endswith(ext)
            for ext in BulkEmployeeService.ALLOWED_EXTENSIONS
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file type. Allowed: {', '.join(BulkEmployeeService.ALLOWED_EXTENSIONS)}",
            )

    @staticmethod
    async def validate_and_parse_csv(
        file: UploadFile, vendor_id: int
    ) -> Tuple[List[BulkEmployeeRow], List[BulkEmployeeError]]:
        """
        Parse and validate CSV file.

        Args:
            file: Uploaded CSV file
            vendor_id: Vendor ID for context

        Returns:
            Tuple[valid_rows, errors]: Validated rows and validation errors
        """
        BulkEmployeeService.validate_file_extension(file.filename or "")

        # Read file content
        content = await file.read()
        try:
            decoded_content = content.decode("utf-8")
        except UnicodeDecodeError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File must be UTF-8 encoded",
            )

        # Parse CSV
        csv_reader = csv.DictReader(io.StringIO(decoded_content))

        valid_rows: List[BulkEmployeeRow] = []
        errors: List[BulkEmployeeError] = []

        # Required columns
        required_columns = {"email", "full_name"}
        if csv_reader.fieldnames is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CSV file is empty or malformed",
            )

        missing_columns = required_columns - set(csv_reader.fieldnames)
        if missing_columns:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Missing required columns: {', '.join(missing_columns)}",
            )

        for row_number, row in enumerate(
            csv_reader, start=2
        ):  # Start at 2 (header is row 1)
            # Check max rows limit
            if row_number > BulkEmployeeService.MAX_ROWS + 1:  # +1 for header
                errors.append(
                    BulkEmployeeError(
                        row_number=row_number,
                        email=row.get("email", ""),
                        field=None,
                        message=f"Exceeded maximum row limit of {BulkEmployeeService.MAX_ROWS}",
                        category="validation",
                    )
                )
                break

            # Skip empty rows
            if not any(row.values()):
                continue

            # Validate row with Pydantic
            try:
                employee_row = BulkEmployeeRow(**row)
                valid_rows.append(employee_row)
            except ValidationError as e:
                # Extract first error for simplicity
                first_error = e.errors()[0]
                errors.append(
                    BulkEmployeeError(
                        row_number=row_number,
                        email=row.get("email", ""),
                        field=".".join(str(loc) for loc in first_error["loc"]),
                        message=first_error["msg"],
                        category="validation",
                    )
                )

        return valid_rows, errors

    @staticmethod
    async def detect_duplicates(
        db: AsyncSession,
        rows: List[BulkEmployeeRow],
        vendor_id: int,
    ) -> Tuple[List[BulkEmployeeRow], List[BulkEmployeeError]]:
        """
        Detect duplicate emails in database and within CSV.

        Args:
            db: Database session
            rows: Validated CSV rows
            vendor_id: Vendor ID for scoping

        Returns:
            Tuple[unique_rows, duplicate_errors]
        """
        # Extract all emails
        emails = [row.email for row in rows]

        # Check for in-CSV duplicates
        seen_emails = set()
        csv_duplicates = set()
        for email in emails:
            if email in seen_emails:
                csv_duplicates.add(email)
            seen_emails.add(email)

        # Check database for existing emails
        result = await db.execute(select(User.email).where(User.email.in_(emails)))
        db_emails = {row[0] for row in result.fetchall()}

        # Build error list and filter unique rows
        errors: List[BulkEmployeeError] = []
        unique_rows: List[BulkEmployeeRow] = []

        for idx, row in enumerate(rows, start=2):  # CSV row numbers start at 2
            if row.email in csv_duplicates:
                errors.append(
                    BulkEmployeeError(
                        row_number=idx,
                        email=row.email,
                        field="email",
                        message="Duplicate email within CSV file",
                        category="duplicate",
                    )
                )
            elif row.email in db_emails:
                errors.append(
                    BulkEmployeeError(
                        row_number=idx,
                        email=row.email,
                        field="email",
                        message="Email already exists in database",
                        category="duplicate",
                    )
                )
            else:
                unique_rows.append(row)

        return unique_rows, errors

    @staticmethod
    async def resolve_manager_emails(
        db: AsyncSession,
        rows: List[BulkEmployeeRow],
        vendor_id: int,
    ) -> Tuple[Dict[str, int], List[BulkEmployeeError]]:
        """
        Resolve manager emails to user IDs.

        Args:
            db: Database session
            rows: Employee rows
            vendor_id: Vendor ID for validation

        Returns:
            Tuple[email_to_id_map, errors]
        """
        # Collect all manager emails and emails in CSV
        manager_emails = {row.manager_email for row in rows if row.manager_email}
        csv_emails = {row.email for row in rows}

        if not manager_emails:
            return {}, []

        # Query users by email (existing managers in database)
        result = await db.execute(
            select(User.id, User.email, EmployeeProfile.vendor_id)
            .join(EmployeeProfile, User.id == EmployeeProfile.user_id)
            .where(
                and_(
                    User.email.in_(manager_emails),
                    EmployeeProfile.vendor_id == vendor_id,
                )
            )
        )
        db_managers = {row[1]: row[0] for row in result.fetchall()}  # email -> user_id

        # Check for unresolved manager emails (not in DB and not in current CSV)
        errors: List[BulkEmployeeError] = []
        unresolved_emails = manager_emails - set(db_managers.keys()) - csv_emails

        for idx, row in enumerate(rows, start=2):
            if row.manager_email and row.manager_email in unresolved_emails:
                errors.append(
                    BulkEmployeeError(
                        row_number=idx,
                        email=row.email,
                        field="manager_email",
                        message=f"Manager email '{row.manager_email}' not found in vendor employees or current upload",
                        category="business_rule",
                    )
                )

        return db_managers, errors

    @staticmethod
    def sort_rows_by_hierarchy(rows: List[BulkEmployeeRow]) -> List[BulkEmployeeRow]:
        """
        Sort rows so managers are created before their reports.
        Uses topological sort to handle hierarchies within the CSV.

        Args:
            rows: Employee rows to sort

        Returns:
            Sorted list of rows (managers first)
        """
        # Build dependency graph: email -> list of emails that depend on it
        csv_emails = {row.email for row in rows}

        # Separate rows with no manager or external manager from those with internal manager
        no_dependency_rows = []
        dependent_rows = []

        for row in rows:
            if not row.manager_email or row.manager_email not in csv_emails:
                # No manager or manager is external (already in DB)
                no_dependency_rows.append(row)
            else:
                # Manager is in this CSV
                dependent_rows.append(row)

        # Sort dependent rows by putting those whose managers appear earlier first
        # Simple approach: multiple passes until all are sorted
        sorted_rows = no_dependency_rows[:]
        sorted_emails = {row.email for row in no_dependency_rows}

        max_iterations = len(dependent_rows) + 1
        iteration = 0

        while dependent_rows and iteration < max_iterations:
            remaining = []
            for row in dependent_rows:
                if row.manager_email in sorted_emails:
                    # Manager is already sorted, we can add this row
                    sorted_rows.append(row)
                    sorted_emails.add(row.email)
                else:
                    # Manager not yet sorted, keep for next iteration
                    remaining.append(row)
            dependent_rows = remaining
            iteration += 1

        # Add any remaining (circular dependencies) at the end
        sorted_rows.extend(dependent_rows)

        return sorted_rows

    @staticmethod
    async def batch_create_employees(
        db: AsyncSession,
        rows: List[BulkEmployeeRow],
        vendor_id: int,
        vendor_name: str,
        manager_email_map: Dict[str, int],
        send_test_mail: bool = False,
        test_recipient_email: str | None = None,
    ) -> Tuple[List[BulkEmployeeSuccess], List[BulkEmployeeError]]:
        """
        Create employees in batches with invite generation.

        Args:
            db: Database session
            rows: Validated employee rows
            vendor_id: Vendor ID
            vendor_name: Vendor name for email template
            manager_email_map: Mapping of manager emails to user IDs (mutable, updated during creation)
            send_test_mail: If True, send only ONE preview email to test recipient
            test_recipient_email: Test recipient email

        Returns:
            Tuple[successful_employees, errors]
        """
        successful: List[BulkEmployeeSuccess] = []
        errors: List[BulkEmployeeError] = []

        # Sort rows so managers are created before their reports
        sorted_rows = BulkEmployeeService.sort_rows_by_hierarchy(rows)

        # Create row number mapping (original row numbers)
        row_to_number = {row.email: idx + 2 for idx, row in enumerate(rows)}

        # Process in mini-batches
        for batch_start in range(0, len(sorted_rows), BulkEmployeeService.BATCH_SIZE):
            batch_end = min(
                batch_start + BulkEmployeeService.BATCH_SIZE, len(sorted_rows)
            )
            batch = sorted_rows[batch_start:batch_end]

            try:
                # Create users and profiles in this batch
                for row in batch:
                    row_number = row_to_number[row.email]

                    try:
                        import secrets
                        import string
                        generated_password = ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(12))
                        from app.core.security import get_password_hash
                        password_hash = get_password_hash(generated_password)

                        # Create User
                        user = User(
                            email=row.email,
                            password_hash=password_hash,
                            user_type=UserType.VENDOR_EMPLOYEE,
                            status=UserStatus.ACTIVE,
                        )
                        db.add(user)
                        await db.flush()  # Get user ID

                        # Add to manager map for subsequent rows
                        manager_email_map[row.email] = user.id

                        # Create EmployeeProfile
                        manager_id = None
                        if row.manager_email:
                            manager_id = manager_email_map.get(row.manager_email)

                        profile = EmployeeProfile(
                            user_id=user.id,
                            vendor_id=vendor_id,
                            full_name=row.full_name,
                            employee_id=row.employee_id,
                            department=row.department,
                            job_title=row.job_title,
                            phone_number=row.phone_number,
                            manager_id=manager_id,
                        )
                        db.add(profile)

                        # Store created employee for email batch
                        success_record = BulkEmployeeSuccess(
                            row_number=row_number,
                            id=user.id,
                            email=user.email,
                            status=user.status.value,
                        )
                        # Store password temporarily for email sending on the success record
                        success_record._temp_password = generated_password
                        successful.append(success_record)

                    except Exception as e:
                        errors.append(
                            BulkEmployeeError(
                                row_number=row_number,
                                email=row.email,
                                field=None,
                                message=f"Database error: {str(e)}",
                                category="system",
                            )
                        )

                # Commit batch
                await db.commit()

            except Exception as e:
                # Rollback batch on failure
                await db.rollback()
                # Mark all batch rows as failed
                for row in batch:
                    row_number = row_to_number[row.email]
                    errors.append(
                        BulkEmployeeError(
                            row_number=row_number,
                            email=row.email,
                            field=None,
                            message=f"Batch transaction failed: {str(e)}",
                            category="system",
                        )
                    )

        # Send emails after all employees are created
        email_to_password = {s.email: getattr(s, '_temp_password', None) for s in successful if hasattr(s, '_temp_password')}
        await BulkEmployeeService._send_bulk_invite_emails(
            db=db,
            sorted_rows=sorted_rows,
            vendor_id=vendor_id,
            vendor_name=vendor_name,
            send_test_mail=send_test_mail,
            test_recipient_email=test_recipient_email,
            email_to_password=email_to_password,
        )

        return successful, errors

    @staticmethod
    async def _send_bulk_invite_emails(
        db: AsyncSession,
        sorted_rows: List[BulkEmployeeRow],
        vendor_id: int,
        vendor_name: str,
        send_test_mail: bool = False,
        test_recipient_email: str | None = None,
        email_to_password: dict[str, str] = None,
    ) -> None:
        """
        Send invite emails for bulk created employees.

        In test mode: Sends only ONE preview email.
        In production mode: Sends emails to all employees.

        Args:
            db: Database session
            sorted_rows: Employee rows that were processed
            vendor_id: Vendor ID
            vendor_name: Vendor name
            send_test_mail: Test mode flag
            test_recipient_email: Test recipient
        """
        from app.core.email.service import email_service
        from app.core.email.config import email_config
        from app.core.email.logging_service import EmailLoggingService
        from app.core.email.schemas import EmailRequest, BulkEmailRequest
        import logging

        logger = logging.getLogger(__name__)

        if email_to_password is None:
            email_to_password = {}

        # Get all created users
        emails_in_batch = [row.email for row in sorted_rows]
        result = await db.execute(select(User).where(User.email.in_(emails_in_batch)))
        created_users = {user.email: user for user in result.scalars().all()}

        # TEST MODE: Send only ONE preview email
        if send_test_mail:
            if sorted_rows:
                first_row = sorted_rows[0]
                user = created_users.get(first_row.email)
                if user:
                    login_link = f"{email_config.FRONTEND_BASE_URL}/login"

                    from app.core.email.templates import EmailTemplateService

                    html_body, text_body = (
                        EmailTemplateService.render_generated_credentials(
                            employee_name=first_row.full_name,
                            vendor_name=vendor_name,
                            login_email=first_row.email,
                            password="PREVIEW_PASSWORD123",
                            login_link=login_link,
                        )
                    )

                    # Add bulk preview banner
                    bulk_banner = f"""
                    <div style="background-color: #d1ecf1; border: 2px solid #0c5460; padding: 15px; margin-bottom: 20px; border-radius: 5px;">
                        <strong>📧 BULK EMPLOYEE CREDENTIALS - TEST MODE</strong><br>
                        This is a preview of the bulk employee credentials email.<br>
                        <strong>Total employees:</strong> {len(sorted_rows)}<br>
                        <strong>Preview for:</strong> {first_row.full_name} ({first_row.email})
                    </div>
                    """

                    email_request = EmailRequest(
                        to=first_row.email,
                        subject=f"[BULK TEST - {len(sorted_rows)} employees] Welcome to {vendor_name} - Your Account Credentials",
                        html_body=bulk_banner + html_body,
                        text_body=text_body,
                        tags={
                            "type": "employee_credentials_bulk_test",
                            "vendor_id": str(vendor_id),
                        },
                    )

                    email_response = await email_service.send_email(
                        email_request,
                        test_mode=True,
                        test_recipient=test_recipient_email,
                    )

                    await EmailLoggingService.log_email_delivery(
                        db=db,
                        email_response=email_response,
                        email_type="employee_credentials_bulk_test",
                        batch_id=f"bulk_test_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}",
                        is_test_mode=True,
                        original_recipient=first_row.email,
                        test_recipient=test_recipient_email,
                        subject=email_request.subject,
                        metadata={
                            "vendor_id": vendor_id,
                            "total_employees": len(sorted_rows),
                        },
                    )

                    logger.info(
                        f"Bulk test mode: Sent preview credentials email for {len(sorted_rows)} employees"
                    )
            return

        # PRODUCTION MODE: Send emails to all employees (async via Celery)
        from app.core.celery_app import celery_app

        for row in sorted_rows:
            user = created_users.get(row.email)
            password = email_to_password.get(row.email)
            if user and password:
                celery_app.send_task(
                    "send_employee_credentials_email_async",
                    kwargs={
                        "employee_email": user.email,
                        "employee_name": row.full_name,
                        "employee_user_id": user.id,
                        "password": password,
                        "vendor_id": vendor_id,
                        "vendor_name": vendor_name,
                        "is_bulk": True,
                    },
                )

        logger.info(f"Queued {len(sorted_rows)} credentials emails for async delivery")

    @staticmethod
    async def process_bulk_upload(
        db: AsyncSession,
        file: UploadFile,
        vendor_id: int,
        vendor_name: str,
        uploaded_by_user_id: int,
        send_test_mail: bool = False,
        test_recipient_email: str | None = None,
    ) -> BulkUploadResponse:
        """
        Public entry point for bulk upload.
        Creates a 'pending' batch and processes immediately for small files.
        """
        start_time = time.time()
        batch_id = f"batch_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:8]}"
        
        # Read content for parsing
        content = await file.read()
        try:
            decoded_content = content.decode("utf-8")
        except UnicodeDecodeError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File must be UTF-8 encoded",
            )

        # Create INITIAL pending batch record
        batch_record = BulkUploadBatch(
            batch_id=batch_id,
            vendor_id=vendor_id,
            uploaded_by_id=uploaded_by_user_id,
            filename=file.filename or "unknown.csv",
            total_rows=0, # Will be updated
            status="processing",
        )
        db.add(batch_record)
        await db.commit()

        # Run processing logic
        return await BulkEmployeeService.run_bulk_upload(
            db=db,
            batch_id=batch_id,
            content=decoded_content,
            vendor_id=vendor_id,
            vendor_name=vendor_name,
            uploaded_by_user_id=uploaded_by_user_id,
            send_test_mail=send_test_mail,
            test_recipient_email=test_recipient_email,
            start_time=start_time
        )

    @staticmethod
    async def run_bulk_upload(
        db: AsyncSession,
        batch_id: str,
        content: str,
        vendor_id: int,
        vendor_name: str,
        uploaded_by_user_id: int,
        send_test_mail: bool = False,
        test_recipient_email: str | None = None,
        start_time: float | None = None,
    ) -> BulkUploadResponse:
        """
        Core processing logic for bulk upload.
        Can be called from a route (sync) or Celery task (async).
        """
        if not start_time:
            start_time = time.time()

        # Parse CSV
        csv_reader = csv.DictReader(io.StringIO(content))
        valid_rows: List[BulkEmployeeRow] = []
        validation_errors: List[BulkEmployeeError] = []
        
        # ... logic moved from process_bulk_upload ...
        # (I will implement the full body in the next step to keep chunks manageable if needed, 
        # but let's try replacing the whole block)
        
        # Step 1: Parse and validate CSV
        for row_number, row in enumerate(csv_reader, start=2):
            if row_number > BulkEmployeeService.MAX_ROWS + 1:
                validation_errors.append(BulkEmployeeError(row_number=row_number, email=row.get("email", row.get("Email", "")), field=None, message=f"Exceeded maximum row limit of {BulkEmployeeService.MAX_ROWS}", category="validation"))
                break
            if not any(row.values()): continue
            
            # Normalize keys to match schema
            normalized_row = {}
            for k, v in row.items():
                if k is None:
                    continue
                clean_k = k.strip().lower()
                # Map common aliases
                if clean_k == 'name':
                    clean_k = 'full_name'
                elif clean_k == 'phone':
                    clean_k = 'phone_number'
                    
                normalized_row[clean_k] = v.strip() if isinstance(v, str) else v

            try:
                employee_row = BulkEmployeeRow(**normalized_row)
                valid_rows.append(employee_row)
            except ValidationError as e:
                first_error = e.errors()[0]
                validation_errors.append(BulkEmployeeError(row_number=row_number, email=normalized_row.get("email", ""), field=".".join(str(loc) for loc in first_error["loc"]), message=first_error["msg"], category="validation"))

        # Step 2: Detect duplicates
        unique_rows, duplicate_errors = await BulkEmployeeService.detect_duplicates(db, valid_rows, vendor_id)

        # Step 3: Resolve manager emails
        manager_map, resolution_errors = await BulkEmployeeService.resolve_manager_emails(db, unique_rows, vendor_id)

        all_errors = validation_errors + duplicate_errors + resolution_errors

        # Step 4: Batch create employees
        successful, creation_errors = await BulkEmployeeService.batch_create_employees(
            db=db, rows=unique_rows, vendor_id=vendor_id, vendor_name=vendor_name, manager_email_map=manager_map,
            send_test_mail=send_test_mail, test_recipient_email=test_recipient_email
        )

        all_errors.extend(creation_errors)

        # Calculate metrics
        processing_time_ms = int((time.time() - start_time) * 1000)
        total_rows = len(valid_rows) + len(validation_errors)

        # Final Update to Batch record
        stmt = update(BulkUploadBatch).where(BulkUploadBatch.batch_id == batch_id).values(
            total_rows=total_rows,
            successful_count=len(successful),
            failed_count=len(all_errors),
            skipped_count=len(duplicate_errors),
            status="completed" if not all_errors or len(successful) > 0 else "failed",
            processing_time_ms=processing_time_ms,
            error_details={"errors": [err.model_dump() for err in all_errors]},
            completed_at=datetime.utcnow()
        )
        await db.execute(stmt)
        await db.commit()

        return BulkUploadResponse(
            batch_id=batch_id,
            total_rows=total_rows,
            successful=len(successful),
            failed=len(all_errors),
            skipped=len(duplicate_errors),
            processing_time_ms=processing_time_ms,
            created_employees=successful,
            skipped_employees=[{"row_number": err.row_number, "email": err.email, "reason": err.message} for err in duplicate_errors],
            failed_employees=all_errors,
            message=None,
            downloadable_report=None
        )

    @staticmethod
    async def get_bulk_upload_history(
        db: AsyncSession,
        vendor_id: int,
        params: PaginatedParams,
    ) -> dict:
        """
        Get bulk upload history for a vendor.
        """
        from app.core.pagination import paginate_query

        query = (
            select(BulkUploadBatch)
            .where(BulkUploadBatch.vendor_id == vendor_id)
            .order_by(BulkUploadBatch.created_at.desc())
        )

        return await paginate_query(
            db=db,
            query=query,
            model=BulkUploadBatch,
            params=params,
        )
