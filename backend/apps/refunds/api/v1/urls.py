from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import IbanValidateView, RefundRequestViewSet

router = DefaultRouter()
router.register(r"refunds", RefundRequestViewSet, basename="refunds")

urlpatterns = [
    path("", include(router.urls)),
    path("iban/validate/", IbanValidateView.as_view(), name="iban-validate"),
]
