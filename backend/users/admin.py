from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    fieldsets = DjangoUserAdmin.fieldsets + (
        (
            "Vmeste",
            {
                "fields": (
                    "role",
                    "phone",
                    "patronymic",
                    "email_verified",
                    "organization_name",
                    "organization_address",
                    "organization_latitude",
                    "organization_longitude",
                    "provider_sphere",
                    "is_demo",
                    "map_hidden",
                )
            },
        ),
    )
    list_display = (
        "username",
        "full_name_display",
        "email",
        "role",
        "map_hidden",
        "is_staff",
        "is_active",
    )
    list_filter = ("role", "map_hidden", "is_demo", "is_active")
    search_fields = ("username", "email", "first_name", "last_name", "patronymic", "organization_name")

    @admin.display(description="ФИО", ordering="last_name")
    def full_name_display(self, obj):
        parts = [obj.last_name, obj.first_name, getattr(obj, "patronymic", "") or ""]
        name = " ".join(p for p in parts if p).strip()
        return name or "—"
