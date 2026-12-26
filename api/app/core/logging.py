import logging
import json
import time
from typing import Any
from app.core.config import settings


class JSONFormatter(logging.Formatter):
    """Custom formatter for JSON logs."""

    def format(self, record: logging.LogRecord) -> str:
        log_record = {
            "timestamp": self.formatTime(record, self.datefmt),
            "level": record.levelname,
            "message": record.getMessage(),
            "logger": record.name,
            "request_id": getattr(record, "request_id", None),
        }
        if record.exc_info:
            log_record["exception"] = self.formatException(record.exc_info)
        return json.dumps(log_record)


class StripQueryString(logging.Filter):
    """Keep reset/invite tokens in query strings out of uvicorn's access log."""

    def filter(self, record: logging.LogRecord) -> bool:
        args = record.args
        if isinstance(args, tuple) and len(args) == 5:
            record.args = (args[0], args[1], str(args[2]).split("?")[0], args[3], args[4])
        return True


def setup_logging():
    """Configure logging for the application."""
    root_logger = logging.getLogger()

    # Remove existing handlers
    for handler in root_logger.handlers[:]:
        root_logger.removeHandler(handler)

    # Console handler
    handler = logging.StreamHandler()
    if not settings.is_local:
        handler.setFormatter(JSONFormatter())
    else:
        # Standard format for local development
        formatter = logging.Formatter(
            "%(asctime)s - [%(request_id)s] - %(name)s - %(levelname)s - %(message)s",
            defaults={"request_id": "GLOBAL"},
        )
        handler.setFormatter(formatter)

    root_logger.addHandler(handler)
    root_logger.setLevel(logging.INFO if not settings.is_local else logging.DEBUG)

    access_logger = logging.getLogger("uvicorn.access")
    if not any(isinstance(f, StripQueryString) for f in access_logger.filters):
        access_logger.addFilter(StripQueryString())
