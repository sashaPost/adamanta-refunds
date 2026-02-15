from __future__ import annotations

from .enums import RefundStatus

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    RefundStatus.PENDING: {RefundStatus.APPROVED, RefundStatus.REJECTED},
    RefundStatus.APPROVED: set(),
    RefundStatus.REJECTED: set(),
}


def is_transition_allowed(from_status: str, to_status: str) -> bool:
    return to_status in ALLOWED_TRANSITIONS.get(from_status, set())
