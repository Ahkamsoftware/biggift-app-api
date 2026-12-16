import csv
import io
import os
import logging
import secrets
from datetime import datetime
from typing import List, Dict, Any, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.users.models import User
from app.users.enums import UserType, UserStatus
from app.profiles.models import EmployeeProfile
from app.wallets.models import Wallet
from app.wallets.enums import WalletType, WalletStatus
from app.bulk_imports.models import BulkImport, BulkImportStatus
from app.core.security import get_password_hash

logger = logging.getLogger(__name__)


from app.core.db import AsyncSessionLocal


class EmployeeBulkService:
    @staticmethod
    async def process_bulk_import(import_id: int):
        """
        Processes a bulk import task.
        Independent of the request session to ensure background safety.
        """
        async with AsyncSessionLocal() as db:
            bulk_import = None
            try:
                # Fetch the import record
                result = await db.execute(
                    select(BulkImport).where(BulkImport.id == import_id)
                )
                bulk_import = result.scalar_one_or_none()
                if not bulk_import:
                    logger.error(f"Bulk import {import_id} not found")
                    return

                bulk_import.status = BulkImportStatus.PROCESSING
                await db.commit()

                error_log = {}
                success_count = 0
                error_count = 0

                # Process file
                try:
                    if not bulk_import.file_path:
                        raise FileNotFoundError("Bulk import record has no file path")

                    with open(bulk_import.file_path, mode="r", encoding="utf-8") as f:
                        reader = csv.DictReader(f)
                        rows = list(reader)
                        bulk_import.total_rows = len(rows)
                        await db.commit()

                        for i, row in enumerate(rows, start=1):
                            email = row.get("email", "").strip()
                            full_name = row.get("full_name", "").strip()

                            if not email or not full_name:
                                error_log[i] = (
                                    "Missing required fields: email or full_name"
                                )
                                error_count += 1
                                continue

                            try:
                                # Check for duplicate email
                                user_exists = await db.execute(
                                    select(User).where(User.email == email)
                                )
                                if user_exists.scalar_one_or_none():
                                    error_log[i] = (
                                        f"User with email {email} already exists"
                                    )
                                    error_count += 1
                                    continue

                                # 1. Create User
                                temp_password = secrets.token_urlsafe(12)
                                user = User(
                                    email=email,
                                    password_hash=get_password_hash(temp_password),
                                    user_type=UserType.VENDOR_EMPLOYEE,
                                    status=UserStatus.ACTIVE,
                                )
                                db.add(user)
                                await db.flush()

                                # 2. Create Employee Profile
                                profile = EmployeeProfile(
                                    user_id=user.id,
                                    vendor_id=bulk_import.vendor_id,
                                    full_name=full_name,
                                    employee_id=row.get("employee_id"),
                                    department=row.get("department"),
                                    job_title=row.get("job_title"),
                                    work_location=row.get("work_location"),
                                )
                                db.add(profile)
                                await db.flush()

                                # 3. Create Wallet
                                wallet = Wallet(
                                    wallet_type=WalletType.EMPLOYEE,
                                    vendor_id=bulk_import.vendor_id,
                                    employee_id=profile.id,
                                    status=WalletStatus.ACTIVE,
                                    version=1,
                                )
                                db.add(wallet)

                                success_count += 1
                                bulk_import.processed_rows = i

                                # Periodically commit to show progress
                                if i % 10 == 0:
                                    await db.commit()

                            except Exception as e:
                                await db.rollback()
                                logger.error(f"Error processing row {i}: {e}")
                                error_log[i] = str(e)
                                error_count += 1
                                continue

                    # Final update
                    bulk_import.status = BulkImportStatus.COMPLETED
                    bulk_import.success_count = success_count
                    bulk_import.error_count = error_count
                    bulk_import.error_log = error_log
                    await db.commit()

                except FileNotFoundError:
                    bulk_import.status = BulkImportStatus.FAILED
                    bulk_import.error_log = {
                        "fatal_error": "Upload file not found on disk"
                    }
                    await db.commit()

            except Exception as e:
                logger.error(f"Bulk import {import_id} fatal failure: {e}")
                if bulk_import:
                    bulk_import.status = BulkImportStatus.FAILED
                    bulk_import.error_log = {
                        "fatal_error": f"Unexpected system error: {str(e)}"
                    }
                    await db.commit()
            finally:
                # The upload holds employee names and emails: never keep it after processing.
                if bulk_import and bulk_import.file_path and os.path.exists(bulk_import.file_path):
                    try:
                        os.remove(bulk_import.file_path)
                    except OSError as e:
                        logger.warning(f"Could not remove {bulk_import.file_path}: {e}")
