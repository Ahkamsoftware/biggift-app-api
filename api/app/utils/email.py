import logging
from typing import List, Optional
from pydantic import NameEmail
from fastapi_mail import FastMail, MessageSchema, MessageType
from app.core.mail_config import mail_settings

logger = logging.getLogger(__name__)


async def send_email(
    subject: str,
    recipients: List[str],
    body: str,
    html: bool = False
) -> bool:
    """
    Centralized email utility using FastAPI-Mail.
    
    Args:
        subject: Email subject line
        recipients: List of recipient email addresses
        body: Email body (plain text or HTML)
        html: Whether the body is HTML (default: False)
        
    Returns:
        bool: True if sent successfully, False otherwise
    """
    if not recipients:
        logger.warning("No recipients provided for email")
        return False

    message = MessageSchema(
        subject=subject,
        recipients=[NameEmail(name=r, email=r) for r in recipients],
        body=body,
        subtype=MessageType.html if html else MessageType.plain
    )

    fm = FastMail(mail_settings.get_fastapi_mail_config())

    try:
        await fm.send_message(message)
        logger.info(f"Email sent successfully to {', '.join(recipients)}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {', '.join(recipients)}: {str(e)}")
        # In production, you might want to re-raise or handle specific SMTP errors
        return False
