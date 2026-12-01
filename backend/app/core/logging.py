"""Privacy-safe structured logging that never records passwords or secrets."""

import logging
import re
from typing import Any

_SENSITIVE_KEY_PATTERN = re.compile(
    r"(password|passwd|secret|api_key|apikey|token|authorization)", re.IGNORECASE
)


class SecretRedactingFilter(logging.Filter):
    """Defense-in-depth filter that prevents accidental secret logging."""

    def filter(self, record: logging.LogRecord) -> bool:
        msg = record.getMessage()
        if _SENSITIVE_KEY_PATTERN.search(msg):
            record.msg = "[REDACTED: message matched sensitive field filter]"
            record.args = ()
        if isinstance(record.args, dict):
            record.args = {
                k: "[REDACTED]" if _SENSITIVE_KEY_PATTERN.search(str(k)) else v
                for k, v in record.args.items()
            }
        return True


def configure_logging(level: str = "INFO") -> None:
    log_level = getattr(logging, level.upper(), logging.INFO)
    handler = logging.StreamHandler()
    handler.setFormatter(
        logging.Formatter("%(asctime)s %(levelname)s [%(name)s] %(message)s")
    )
    handler.addFilter(SecretRedactingFilter())

    root = logging.getLogger("quantumpass")
    root.setLevel(log_level)
    root.handlers.clear()
    root.addHandler(handler)
    root.propagate = False


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(f"quantumpass.{name}")


def safe_log_extra(**kwargs: Any) -> dict[str, Any]:
    return {
        k: "[REDACTED]" if _SENSITIVE_KEY_PATTERN.search(k) else v
        for k, v in kwargs.items()
    }
