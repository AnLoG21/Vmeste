from django.contrib import admin

from .models import Barrier, BarrierGrant, BarrierOpenRequest


@admin.register(Barrier)
class BarrierAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "owner", "dial_number", "is_active", "created_at")
    list_filter = ("is_active",)
    search_fields = ("name", "dial_number", "owner__username")


@admin.register(BarrierGrant)
class BarrierGrantAdmin(admin.ModelAdmin):
    list_display = ("id", "barrier", "user", "email", "granted_by", "created_at")
    search_fields = ("email", "user__username", "barrier__name")


@admin.register(BarrierOpenRequest)
class BarrierOpenRequestAdmin(admin.ModelAdmin):
    list_display = ("id", "barrier", "requested_by", "status", "created_at", "finished_at")
    list_filter = ("status",)
