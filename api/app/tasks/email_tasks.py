"""
Async Email Tasks (Celery)

Background tasks for sending employee invite emails and other
email notifications asynchronously.
"""

import logging
import asyncio
from celery import Task
from app.core.celery_app import celery_app

logger = logging.getLogger(__name__)


class DatabaseTask(Task):
    """Base task with database session management"""

    _db = None

    @property
    def db(self):
        if self._db is None:
            from sqlalchemy.ext.asyncio import (
                create_async_engine,
                AsyncSession,
                async_sessionmaker,
            )
            from app.core.config import settings

            engine = create_async_engine(settings.DATABASE_URL, echo=False)
            async_session_maker = async_sessionmaker(engine, expire_on_commit=False)
            self._db = async_session_maker
        return self._db


@celery_app.task(name="send_email_task")
def send_email_task(email_to: str, subject: str, message: str):
    """
    Mock email sending task.
    In real implementation, use app.core.email.send_email
    """
    logger.info(f"START sending email to {email_to} with subject '{subject}'")

    # Simulate work
    import time

    time.sleep(2)

    logger.info(f"DONE sending email to {email_to}")
    return True


@celery_app.task(
    name="send_employee_credentials_email_async", bind=True, base=DatabaseTask, max_retries=3
)
def send_employee_credentials_email_async(
    self,
    employee_email: str,
    employee_name: str,
    employee_user_id: int,
    password: str,
    vendor_id: int,
    vendor_name: str,
    is_bulk: bool = False,
):
    """
    Async task for sending auto-generated credentials emails.
    """
    from sqlalchemy.ext.asyncio import (
        create_async_engine,
        AsyncSession,
        async_sessionmaker,
    )
    from app.core.config import settings
    from app.core.email.service import email_service
    from app.core.email.logging_service import EmailLoggingService

    logger.info(
        f"START async credentials email: email={employee_email}, user_id={employee_user_id}, bulk={is_bulk}"
    )

    async def send_credentials():
        engine = create_async_engine(settings.DATABASE_URL, echo=False)
        async_session_maker = async_sessionmaker(engine, expire_on_commit=False)

        async with async_session_maker() as db:
            try:
                email_response = await email_service.send_generated_credentials(
                    employee_email=employee_email,
                    employee_name=employee_name,
                    vendor_name=vendor_name,
                    password=password,
                    test_mode=False,
                    test_recipient=None,
                )

                await EmailLoggingService.log_email_delivery(
                    db=db,
                    email_response=email_response,
                    email_type=(
                        "employee_credentials" if not is_bulk else "employee_credentials_bulk"
                    ),
                    recipient_user_id=employee_user_id,
                    is_test_mode=False,
                    subject=f"Welcome to {vendor_name} - Your Account Credentials",
                    metadata={
                        "vendor_id": vendor_id,
                        "is_bulk": is_bulk,
                    },
                )

                logger.info(
                    f"DONE async credentials email: email_id={email_response.email_id}, status={email_response.status}"
                )

                return {
                    "status": email_response.status.value,
                    "email_id": email_response.email_id,
                    "recipient": email_response.recipient,
                }

            except Exception as e:
                logger.error(
                    f"Failed to send credentials email: employee={employee_email}, error={str(e)}"
                )
                raise self.retry(exc=e, countdown=60 * (2**self.request.retries))

    return asyncio.run(send_credentials())



# Legacy task for backward compatibility
@celery_app.task(name="send_employee_invite_email")
def send_employee_invite_email(
    email: str,
    name: str,
    token: str,
    vendor_name: str | None = None,
):
    """
    Legacy task - redirects to new async task.
    Kept for backward compatibility.
    """
    logger.warning(
        "Using legacy send_employee_invite_email task. "
        "Consider migrating to send_employee_invite_email_async."
    )

    # Forward to new task
    return celery_app.send_task(
        "send_employee_invite_email_async",
        kwargs={
            "employee_email": email,
            "employee_name": name,
            "employee_user_id": 0,  # Unknown in legacy mode
            "invite_token": token,
            "vendor_id": 0,  # Unknown in legacy mode
            "vendor_name": vendor_name or "BigGift",
            "is_bulk": False,
        },
    )
