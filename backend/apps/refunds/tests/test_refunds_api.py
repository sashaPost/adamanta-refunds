from __future__ import annotations

import pytest
from rest_framework.test import APIClient

from apps.refunds.models import RefundRequest, RefundStatusHistory


@pytest.fixture()
def api_client() -> APIClient:
    return APIClient()


def test_create_refund_invalid_iban_returns_400(monkeypatch, api_client: APIClient, user):
    api_client.force_authenticate(user=user)

    # Simulate provider says "invalid"
    def fake_validate(self, iban: str):
        return {"valid": False, "countryCode": "DE"}

    monkeypatch.setattr("apps.refunds.infra.iban_client.IbanClient.validate", fake_validate)

    resp = api_client.post(
        "/api/v1/refunds/",
        data={"iban": "DE123", "items": [{"sku": "A", "name": "Item", "quantity": 1}]},
        format="json",
    )
    assert resp.status_code == 400


def test_user_cannot_access_others_refund(monkeypatch, api_client: APIClient, user, other_user):
    # Create refund for other_user with valid IBAN
    def fake_validate(self, iban: str):
        return {"valid": True, "countryCode": "DE"}

    monkeypatch.setattr("apps.refunds.infra.iban_client.IbanClient.validate", fake_validate)

    api_client.force_authenticate(user=other_user)
    create = api_client.post(
        "/api/v1/refunds/",
        data={
            "iban": "DE89370400440532013000",
            "items": [{"sku": "A", "name": "Item", "quantity": 1}],
        },
        format="json",
    )
    assert create.status_code == 201
    rid = create.data["id"]

    # Now user tries to read it -> should be 404 (not leaking existence)
    api_client.force_authenticate(user=user)
    resp = api_client.get(f"/api/v1/refunds/{rid}/")
    assert resp.status_code == 404


def test_admin_status_update_creates_history(monkeypatch, api_client: APIClient, user, admin_user):
    def fake_validate(self, iban: str):
        return {"valid": True, "countryCode": "DE"}

    monkeypatch.setattr("apps.refunds.infra.iban_client.IbanClient.validate", fake_validate)

    api_client.force_authenticate(user=user)
    create = api_client.post(
        "/api/v1/refunds/",
        data={
            "iban": "DE89370400440532013000",
            "items": [{"sku": "A", "name": "Item", "quantity": 1}],
        },
        format="json",
    )
    assert create.status_code == 201
    rid = create.data["id"]

    api_client.force_authenticate(user=admin_user)
    upd = api_client.patch(
        f"/api/v1/refunds/{rid}/status/", data={"status": "approved"}, format="json"
    )
    assert upd.status_code == 200

    rr = RefundRequest.objects.get(id=rid)
    assert rr.status == "approved"
    assert RefundStatusHistory.objects.filter(
        refund_request=rr, from_status="pending", to_status="approved"
    ).exists()


def test_external_iban_failure_returns_503(monkeypatch, api_client: APIClient, user):
    api_client.force_authenticate(user=user)

    def fake_validate(self, iban: str):
        raise TimeoutError("boom")

    monkeypatch.setattr("apps.refunds.infra.iban_client.IbanClient.validate", fake_validate)

    resp = api_client.post(
        "/api/v1/refunds/",
        data={
            "iban": "DE89370400440532013000",
            "items": [{"sku": "A", "name": "Item", "quantity": 1}],
        },
        format="json",
    )
    assert resp.status_code == 503
