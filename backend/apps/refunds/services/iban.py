from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from typing import Any, Final

from django.conf import settings

from ..domain.errors import IbanValidationUnavailable, InvalidIban
from ..infra.cache import cache_get, cache_set
from ..infra.iban_client import IbanClient, parse_iban_validation_payload

logger = logging.getLogger(__name__)


DEFAULT_IBAN_API_BASE_URL = "https://matavi.eu/iban"
DEFAULT_IBAN_API_TIMEOUT_SECONDS = 4.0

IBAN_CACHE_TTL_SECONDS: Final[int] = 24 * 60 * 60
IBAN_CACHE_KEY_PREFIX: Final[str] = "iban_validation:v1:"


@dataclass(frozen=True)
class IbanValidationResult:
    is_valid: bool
    country_code: str | None = None


def normalize_iban(raw: str) -> str:
    """Normalize IBAN input to provider/cache canonical form."""
    return re.sub(r"\s+", "", raw or "").upper()


def validate_iban(iban_raw: str) -> IbanValidationResult:
    iban = normalize_iban(iban_raw)
    if not iban:
        raise InvalidIban("IBAN is empty.")

    cache_enabled = bool(getattr(settings, "IBAN_CACHE_ENABLED", True))
    cache_key = f"{IBAN_CACHE_KEY_PREFIX}{iban}"

    if cache_enabled:
        cached = cache_get(cache_key)
        if cached is not None:
            result = IbanValidationResult(**cached)
            if not result.is_valid:
                raise InvalidIban("Invalid IBAN.")
            return result

    base_url = str(getattr(settings, "IBAN_API_BASE_URL", DEFAULT_IBAN_API_BASE_URL))
    timeout_seconds = float(
        getattr(settings, "IBAN_API_TIMEOUT_SECONDS", DEFAULT_IBAN_API_TIMEOUT_SECONDS)
    )
    retries = int(getattr(settings, "IBAN_API_RETRIES", 1))

    client = IbanClient(
        base_url=base_url,
        timeout_seconds=timeout_seconds,
        retries=retries,
    )

    try:
        payload: dict[str, Any] = client.validate(iban)
    except Exception as exc:
        logger.exception("IBAN validation call failed", extra={"iban": iban})
        raise IbanValidationUnavailable("IBAN validation service unavailable.") from exc

    try:
        is_valid, country_code = parse_iban_validation_payload(payload)
    except ValueError as exc:
        logger.warning(
            "IBAN provider returned unexpected payload",
            extra={"iban": iban, "error": str(exc)},
        )
        raise IbanValidationUnavailable("IBAN validation service unavailable.") from exc

    result = IbanValidationResult(is_valid=is_valid, country_code=country_code)

    if cache_enabled:
        cache_set(
            cache_key,
            {"is_valid": result.is_valid, "country_code": result.country_code},
            IBAN_CACHE_TTL_SECONDS,
        )

    if not result.is_valid:
        raise InvalidIban("Invalid IBAN.")

    return result
