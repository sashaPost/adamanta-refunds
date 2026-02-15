from __future__ import annotations

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import caches
from django.test.utils import override_settings
from rest_framework.test import APIClient


@pytest.fixture
def api_client() -> APIClient:
    return APIClient()


@pytest.fixture()
def user(db):
    User = get_user_model()
    return User.objects.create_user(username="user1", password="user1pass123")


@pytest.fixture()
def other_user(db):
    User = get_user_model()
    return User.objects.create_user(username="user2", password="user2pass123")


@pytest.fixture()
def admin_user(db):
    User = get_user_model()
    return User.objects.create_user(username="admin", password="adminpass123", is_staff=True)


@pytest.fixture(autouse=True)
def use_locmem_cache():
    """Tests should not depend on a running Redis instance."""
    with override_settings(
        CACHES={
            "default": {
                "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
                "LOCATION": "test-cache",
            }
        }
    ):
        yield
        caches["default"].clear()
