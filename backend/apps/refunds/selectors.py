from __future__ import annotations

from django.contrib.auth.models import User
from django.db.models import QuerySet

from .models import RefundRequest


def refunds_qs_for_user(user: User) -> QuerySet[RefundRequest]:
    qs = RefundRequest.objects.all()
    if not user.is_staff:
        qs = qs.filter(user=user)
    return qs
