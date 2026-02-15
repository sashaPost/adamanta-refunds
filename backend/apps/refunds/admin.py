from __future__ import annotations

from django.contrib import admin

from .models import RefundRequest, RefundRequestItem, RefundStatusHistory


class RefundRequestItemInline(admin.TabularInline):
    model = RefundRequestItem
    extra = 0


class RefundStatusHistoryInline(admin.TabularInline):
    model = RefundStatusHistory
    extra = 0
    readonly_fields = ("changed_at",)


@admin.register(RefundRequest)
class RefundRequestAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "status", "country", "created_at")
    list_filter = ("status", "country")
    search_fields = ("id", "user__username", "iban")
    inlines = (RefundRequestItemInline, RefundStatusHistoryInline)


@admin.register(RefundStatusHistory)
class RefundStatusHistoryAdmin(admin.ModelAdmin):
    list_display = ("refund_request", "from_status", "to_status", "changed_by", "changed_at")
    list_filter = ("from_status", "to_status")
