"""
Product Request Enums.
"""

from enum import Enum


class RequestStatus(str, Enum):
    """
    Status of a product request.
    """

    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    CLARIFICATION_NEEDED = "CLARIFICATION_NEEDED"
