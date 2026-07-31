"""ALLOY: opt-in product identity owned by the independently deployed STT runtime."""
from __future__ import annotations

import os

UPSTREAM_PRODUCT_NAME = "Vexa"
ALLOY_PRODUCT_NAME = "Alloy.Meeting"


def is_alloy_branding_enabled(raw: str | None = None) -> bool:
    """Return true only for the explicit downstream activation value."""
    resolved = os.getenv("ALLOY_BRANDING") if raw is None else raw
    return resolved is not None and resolved.strip() == "1"


def product_name(raw: str | None = None) -> str:
    """Return the downstream name only when the runtime explicitly supplies exact ``1``."""
    return ALLOY_PRODUCT_NAME if is_alloy_branding_enabled(raw) else UPSTREAM_PRODUCT_NAME


def transcription_service_name(raw: str | None = None) -> str:
    """Return the human-facing transcription service identity."""
    return f"{product_name(raw)} Transcription Service"
