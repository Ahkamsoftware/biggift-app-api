from abc import ABC, abstractmethod
from typing import List, Optional


class EmailProvider(ABC):
    """
    Abstract Interface for Email Delivery Providers.
    Allows swapping between AWS SES, SendGrid, Mailgun, or Console Mock.
    """

    @abstractmethod
    async def send_email(
        self,
        to_email: str,
        subject: str,
        body_html: str,
        from_email: Optional[str] = None,
    ) -> str:
        """
        Send an email.
        Returns: proper provider message ID (or raises exception).
        """
        pass


class ConsoleMockEmailProvider(EmailProvider):
    """
    Development provider that just prints to stdout.
    """

    async def send_email(
        self,
        to_email: str,
        subject: str,
        body_html: str,
        from_email: Optional[str] = None,
    ) -> str:
        print(f"--- [MOCK EMAIL] To: {to_email} | Subject: {subject} ---")
        # print(body_html) # verbose
        return f"mock-msg-id-{to_email}"
