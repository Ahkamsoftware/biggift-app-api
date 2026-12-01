import os
import time
import binascii
from datetime import datetime


def generate_event_id() -> str:
    """
    Generate a time-sortable unique ID (simplified ULID-like).
    Format: <timestamp_ms>-<random_hex>
    """
    timestamp_ms = int(time.time() * 1000)
    random_part = binascii.hexlify(os.urandom(8)).decode()
    return f"{timestamp_ms:x}-{random_part}"
