from __future__ import annotations

from typing import Any

from rest_framework import serializers

from ...domain.enums import RefundStatus
from ...models import RefundRequest, RefundRequestItem, RefundStatusHistory
from ...services.iban import normalize_iban
from ...services.refunds import RefundCreateIn, RefundItemIn


class RefundRequestItemInSerializer(serializers.Serializer):
    sku = serializers.CharField(max_length=64)
    name = serializers.CharField(max_length=256)
    quantity = serializers.IntegerField(min_value=1)
    price = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        allow_null=True,
    )


class RefundCreateSerializer(serializers.Serializer):
    iban = serializers.CharField(max_length=34)
    items = RefundRequestItemInSerializer(many=True)

    def validate_iban(self, value: str) -> str:
        v = normalize_iban(value)
        if len(v) < 10:
            raise serializers.ValidationError("IBAN looks too short.")
        return v

    def to_domain(self) -> RefundCreateIn:
        items = [
            RefundItemIn(
                sku=item["sku"],
                name=item["name"],
                quantity=item["quantity"],
                price=str(item["price"]) if item.get("price") is not None else None,
            )
            for item in self.validated_data["items"]
        ]
        return RefundCreateIn(iban=self.validated_data["iban"], items=items)


class RefundRequestItemOutSerializer(serializers.ModelSerializer[RefundRequestItem]):
    class Meta:
        model = RefundRequestItem
        fields = ("sku", "name", "quantity", "price")


class RefundStatusHistorySerializer(serializers.ModelSerializer[RefundStatusHistory]):
    changed_by = serializers.SerializerMethodField()

    class Meta:
        model = RefundStatusHistory
        fields = ("from_status", "to_status", "changed_at", "changed_by")

    def get_changed_by(self, obj: RefundStatusHistory) -> dict[str, Any]:
        return {
            "id": obj.changed_by_id,
            "username": getattr(obj.changed_by, "username", None),
        }


class RefundRequestListSerializer(serializers.ModelSerializer[RefundRequest]):
    class Meta:
        model = RefundRequest
        fields = ("id", "status", "country", "created_at", "updated_at")


class RefundRequestDetailSerializer(serializers.ModelSerializer[RefundRequest]):
    items = RefundRequestItemOutSerializer(many=True)
    status_history = RefundStatusHistorySerializer(many=True)

    class Meta:
        model = RefundRequest
        fields = (
            "id",
            "iban",
            "country",
            "status",
            "created_at",
            "updated_at",
            "items",
            "status_history",
        )


class RefundStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=RefundStatus.choices)


class IbanValidateInSerializer(serializers.Serializer):
    iban = serializers.CharField(max_length=34)

    def validate_iban(self, value: str) -> str:
        v = normalize_iban(value)
        if len(v) < 10:
            raise serializers.ValidationError("IBAN looks too short.")
        return v


class IbanValidateOutSerializer(serializers.Serializer):
    valid = serializers.BooleanField()
