from rest_framework import serializers

from .models import Barrier, BarrierGrant, BarrierOpenRequest


class BarrierSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    dial_number = serializers.SerializerMethodField()

    class Meta:
        model = Barrier
        fields = ("id", "name", "dial_number", "is_active", "role", "created_at", "updated_at")
        read_only_fields = ("id", "is_active", "created_at", "updated_at")

    def get_role(self, obj):
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user and obj.owner_id == getattr(user, "id", None):
            return "owner"
        return "guest"

    def get_dial_number(self, obj):
        """Only the owner sees the full number; guests only need the open button."""
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user and obj.owner_id == getattr(user, "id", None):
            return obj.dial_number
        return ""


class BarrierCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=120, required=False, allow_blank=True, default="Шлагбаум")
    dial_number = serializers.CharField(max_length=32)

    def validate_dial_number(self, value):
        raw = "".join(ch for ch in str(value or "") if ch.isdigit() or ch == "+")
        digits = "".join(ch for ch in raw if ch.isdigit())
        if len(digits) < 10:
            raise serializers.ValidationError("Укажите номер шлагбаума (не короче 10 цифр).")
        if raw.startswith("+"):
            return "+" + digits
        if digits.startswith("8") and len(digits) == 11:
            return "+7" + digits[1:]
        if digits.startswith("7") and len(digits) == 11:
            return "+" + digits
        return "+" + digits if not raw.startswith("+") else raw


class BarrierGrantSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = BarrierGrant
        fields = ("id", "user_id", "username", "email", "created_at")
        read_only_fields = fields


class BarrierGrantCreateSerializer(serializers.Serializer):
    email = serializers.EmailField()


class BarrierOpenRequestSerializer(serializers.ModelSerializer):
    dial_number = serializers.CharField(source="barrier.dial_number", read_only=True)
    barrier_name = serializers.CharField(source="barrier.name", read_only=True)
    requested_by_username = serializers.CharField(source="requested_by.username", read_only=True)

    class Meta:
        model = BarrierOpenRequest
        fields = (
            "id",
            "barrier_id",
            "barrier_name",
            "dial_number",
            "requested_by_id",
            "requested_by_username",
            "status",
            "error",
            "created_at",
            "claimed_at",
            "finished_at",
        )
        read_only_fields = fields
