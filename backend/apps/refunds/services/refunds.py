from __future__ import annotations

import logging
from dataclasses import dataclass

from django.contrib.auth.models import User
from django.db import transaction

from ..domain.enums import RefundStatus
from ..domain.errors import InvalidStatusTransition
from ..domain.rules import is_transition_allowed
from ..models import RefundRequest, RefundRequestItem, RefundStatusHistory
from .iban import normalize_iban, validate_iban

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class RefundItemIn:
    sku: str
    name: str
    quantity: int
    price: str | None = None


@dataclass(frozen=True)
class RefundCreateIn:
    iban: str
    items: list[RefundItemIn]


@transaction.atomic
def create_refund(*, user: User, data: RefundCreateIn) -> RefundRequest:
    validation = validate_iban(data.iban)
    refund = RefundRequest.objects.create(
        user=user,
        iban=normalize_iban(data.iban),
        country=(validation.country_code or "")[:2],
        status=RefundStatus.PENDING,
    )
    RefundRequestItem.objects.bulk_create(
        [
            RefundRequestItem(
                refund_request=refund,
                sku=item.sku,
                name=item.name,
                quantity=item.quantity,
                price=item.price,
            )
            for item in data.items
        ]
    )
    return refund


@transaction.atomic
def change_status(
    *,
    admin_user: User,
    refund: RefundRequest,
    to_status: str,
) -> RefundRequest:
    from_status = refund.status
    if not is_transition_allowed(from_status, to_status):
        raise InvalidStatusTransition(f"Transition {from_status}->{to_status} is not allowed.")

    refund.status = to_status
    refund.save(update_fields=["status", "updated_at"])

    RefundStatusHistory.objects.create(
        refund_request=refund,
        changed_by=admin_user,
        from_status=from_status,
        to_status=to_status,
    )

    logger.info(
        "Refund status changed",
        extra={
            "refund_id": refund.id,
            "from_status": from_status,
            "to_status": to_status,
            "changed_by": admin_user.id,
        },
    )
    return refund
