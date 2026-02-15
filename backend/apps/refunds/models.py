from __future__ import annotations

from django.conf import settings
from django.db import models
from django.utils import timezone

from .domain.enums import RefundStatus


class RefundRequest(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="refund_requests",
        db_index=True,
    )

    iban = models.CharField(max_length=34)
    country = models.CharField(max_length=2, db_index=True)
    status = models.CharField(
        max_length=16,
        choices=RefundStatus.choices,
        default=RefundStatus.PENDING,
        db_index=True,
    )

    created_at = models.DateTimeField(default=timezone.now, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = (
            models.Index(fields=["user", "created_at"]),
            models.Index(fields=["status", "created_at"]),
            models.Index(fields=["country", "created_at"]),
        )

    def __str__(self) -> str:
        return f"RefundRequest(id={self.pk}, user={self.user_id}, status={self.status})"


class RefundRequestItem(models.Model):
    refund_request = models.ForeignKey(
        RefundRequest,
        on_delete=models.CASCADE,
        related_name="items",
    )

    sku = models.CharField(max_length=64)
    name = models.CharField(max_length=256)
    quantity = models.PositiveIntegerField()
    price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)

    class Meta:
        indexes = (
            models.Index(fields=["refund_request"]),
            models.Index(fields=["sku"]),
        )

    def __str__(self) -> str:
        return f"Item(refund={self.refund_request_id}, sku={self.sku}, qty={self.quantity})"


class RefundStatusHistory(models.Model):
    refund_request = models.ForeignKey(
        RefundRequest,
        on_delete=models.CASCADE,
        related_name="status_history",
    )
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="refund_status_changes",
    )

    from_status = models.CharField(max_length=16, choices=RefundStatus.choices)
    to_status = models.CharField(max_length=16, choices=RefundStatus.choices)
    changed_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        indexes = (models.Index(fields=["refund_request", "changed_at"]),)

    def __str__(self) -> str:
        return (
            f"StatusChange(refund={self.refund_request_id}, {self.from_status}->{self.to_status})"
        )
