from __future__ import annotations

from typing import Any, cast

from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.generics import GenericAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response

from ...domain.errors import IbanValidationUnavailable, InvalidIban, InvalidStatusTransition
from ...models import RefundRequest
from ...permissions import IsAdmin
from ...selectors import refunds_qs_for_user
from ...services.iban import validate_iban
from ...services.refunds import change_status, create_refund
from .filters import RefundRequestFilter
from .serializers import (
    IbanValidateInSerializer,
    IbanValidateOutSerializer,
    RefundCreateSerializer,
    RefundRequestDetailSerializer,
    RefundRequestListSerializer,
    RefundStatusUpdateSerializer,
)


class RefundRequestViewSet(viewsets.GenericViewSet):
    queryset = RefundRequest.objects.all()
    permission_classes = (IsAuthenticated,)
    filter_backends = (DjangoFilterBackend,)
    filterset_class = RefundRequestFilter
    serializer_class = RefundRequestListSerializer

    def get_queryset(self) -> Any:
        if getattr(self, "swagger_fake_view", False):
            return RefundRequest.objects.none()
        if not getattr(self.request, "user", None) or not self.request.user.is_authenticated:
            return RefundRequest.objects.none()

        qs = refunds_qs_for_user(cast(User, self.request.user))
        if self.action == "retrieve":
            return qs.prefetch_related("items", "status_history", "status_history__changed_by")
        return qs

    def get_serializer_class(self) -> type[Any]:
        if self.action == "retrieve":
            return RefundRequestDetailSerializer
        if self.action == "create":
            return RefundCreateSerializer
        if self.action == "update_status":
            return RefundStatusUpdateSerializer
        return RefundRequestListSerializer

    def list(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        qs = self.filter_queryset(self.get_queryset()).order_by("-created_at")
        serializer = RefundRequestListSerializer(qs, many=True)
        return Response(serializer.data)

    def retrieve(
        self, request: Request, pk: int | None = None, *args: Any, **kwargs: Any
    ) -> Response:
        obj = get_object_or_404(self.get_queryset(), pk=pk)
        serializer = RefundRequestDetailSerializer(obj)
        return Response(serializer.data)

    @extend_schema(
        request=RefundCreateSerializer,
        responses={
            201: inline_serializer(
                name="RefundCreateResponse",
                fields={"id": serializers.IntegerField()},
            ),
            400: inline_serializer(
                name="RefundCreateBadRequest",
                fields={"detail": serializers.CharField()},
            ),
            503: inline_serializer(
                name="RefundCreateServiceUnavailable",
                fields={"detail": serializers.CharField()},
            ),
        },
    )
    def create(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        s = RefundCreateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        try:
            refund = create_refund(user=cast(User, request.user), data=s.to_domain())
        except InvalidIban as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except IbanValidationUnavailable as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response({"id": refund.id}, status=status.HTTP_201_CREATED)

    @action(
        detail=True,
        methods=["patch"],
        url_path="status",
        permission_classes=(IsAuthenticated, IsAdmin),
    )
    @extend_schema(
        request=RefundStatusUpdateSerializer,
        responses={
            200: inline_serializer(
                name="RefundStatusUpdateResponse",
                fields={"status": serializers.CharField()},
            ),
            409: inline_serializer(
                name="RefundStatusUpdateConflict",
                fields={"detail": serializers.CharField()},
            ),
        },
    )
    def update_status(
        self, request: Request, pk: int | None = None, *args: Any, **kwargs: Any
    ) -> Response:
        obj = get_object_or_404(refunds_qs_for_user(cast(User, request.user)), pk=pk)
        s = RefundStatusUpdateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        try:
            change_status(admin_user=cast(User, request.user), refund=obj, to_status=s.validated_data["status"])   
        except InvalidStatusTransition as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        return Response({"status": obj.status}, status=status.HTTP_200_OK)


class IbanValidateView(GenericAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = IbanValidateInSerializer

    @extend_schema(
        request=IbanValidateInSerializer,
        responses={
            200: IbanValidateOutSerializer,
            400: inline_serializer(
                name="IbanValidateBadRequest",
                fields={"detail": serializers.CharField()},
            ),
            503: inline_serializer(
                name="IbanValidateServiceUnavailable",
                fields={"detail": serializers.CharField()},
            ),
        },
    )

    def post(self, request: Request, *args: Any, **kwargs: Any) -> Response:        
        s = self.get_serializer(data=request.data)
        s.is_valid(raise_exception=True)
        iban: str = s.validated_data["iban"]
        try:
            validate_iban(iban)
        except InvalidIban as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except IbanValidationUnavailable as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        out = IbanValidateOutSerializer({"valid": True})
        return Response(out.data, status=status.HTTP_200_OK)
