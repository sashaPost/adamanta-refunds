from __future__ import annotations

from typing import Any

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry


class IbanClient:
    """Minimal HTTP client wrapper around the external IBAN validation provider."""

    def __init__(
        self,
        base_url: str,
        timeout_seconds: float = 4.0,
        retries: int = 1,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.timeout_seconds = timeout_seconds
        self.session = self._build_session(retries=retries)

    @staticmethod
    def _build_session(retries: int) -> requests.Session:
        session = requests.Session()
        if retries <= 0:
            return session
        retry = Retry(
            total=retries,
            connect=retries,
            read=retries,
            status=retries,
            backoff_factor=0.2,
            status_forcelist=(500, 502, 503, 504),
            allowed_methods=("GET",),
            raise_on_status=False,
        )
        adapter = HTTPAdapter(max_retries=retry)
        session.mount("http://", adapter)
        session.mount("https://", adapter)
        return session

    def validate(self, iban: str) -> dict[str, Any]:
        #   GET https://matavi.eu/iban/validate/{iban}
        url = f"{self.base_url}/validate/{iban}"
        resp = self.session.get(url, timeout=self.timeout_seconds)
        resp.raise_for_status()
        data: dict[str, Any] = resp.json()
        return data


def parse_iban_validation_payload(payload: dict[str, Any]) -> tuple[bool, str | None]:
    """
    Normalize provider payload into a stable internal contract.
    Raises ValueError if the payload does not look like a valid provider response.
    """
    if "valid" not in payload:
        raise ValueError("IBAN provider response missing 'valid'.")

    valid_raw = payload.get("valid")
    if isinstance(valid_raw, bool):
        is_valid = valid_raw
    elif isinstance(valid_raw, int | str):
        if str(valid_raw).strip().lower() in {"1", "true", "yes"}:
            is_valid = True
        elif str(valid_raw).strip().lower() in {"0", "false", "no"}:
            is_valid = False
        else:
            raise ValueError("IBAN provider 'valid' value is not parseable.")
    else:
        raise ValueError("IBAN provider 'valid' value has unsupported type.")

    cc = payload.get("countryCode") or payload.get("country_code")
    country_code = None if cc is None else str(cc).strip().upper()[:2] or None
    return is_valid, country_code
