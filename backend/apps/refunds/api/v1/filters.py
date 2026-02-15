from __future__ import annotations

import django_filters

from ...models import RefundRequest


class RefundRequestFilter(django_filters.FilterSet):
    status = django_filters.CharFilter(field_name="status")
    country = django_filters.CharFilter(field_name="country")
    created_from = django_filters.IsoDateTimeFilter(field_name="created_at", lookup_expr="gte")
    created_to = django_filters.IsoDateTimeFilter(field_name="created_at", lookup_expr="lte")

    class Meta:
        model = RefundRequest
        fields = ("status", "country", "created_from", "created_to")
