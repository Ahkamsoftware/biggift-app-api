"""
Shared field types for user-entered links and titles.

SafeLink   — a CTA / redirect link rendered as <a href>. Only site-relative paths
             ("/products", "#faq") and http(s) URLs are allowed, so values such as
             "javascript:alert(1)" or "data:text/html,..." can't be stored and later
             executed by the storefront.
NonBlankTitle — stripped, at least one character (a title of only spaces would
             otherwise save with an empty slug).
"""
from typing import Annotated, Optional
from urllib.parse import urlparse

from pydantic import AfterValidator, StringConstraints


def check_link(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    value = value.strip()
    if not value:
        return None
    if value.startswith("//"):
        raise ValueError("Protocol-relative links are not allowed; use /path or https://...")
    if value.startswith(("/", "#", "?")):
        return value
    parsed = urlparse(value)
    if parsed.scheme.lower() in ("http", "https") and parsed.netloc:
        return value
    raise ValueError("Link must be a site path like /products or an http(s) URL")


SafeLink = Annotated[Optional[str], AfterValidator(check_link)]
NonBlankTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
