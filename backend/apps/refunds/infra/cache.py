from __future__ import annotations

from typing import Any, TypeVar, cast

from django.core.cache import cache

T = TypeVar("T")


def cache_get(key: str) -> Any | None:
    return cache.get(key)


def cache_get_typed(key: str, *, default: T | None = None) -> T | None:
    value = cache.get(key, default)
    return cast(T | None, value)


def cache_set(key: str, value: Any, ttl_seconds: int) -> None:
    cache.set(key, value, ttl_seconds)
