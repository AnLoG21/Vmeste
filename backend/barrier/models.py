from django.conf import settings
from django.db import models


class Barrier(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="barriers_owned",
    )
    name = models.CharField(max_length=120, default="Шлагбаум")
    dial_number = models.CharField(
        max_length=32,
        help_text="Номер шлагбаума в международном формате, например +79001234567",
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Barrier#{self.pk} {self.name}"


class BarrierGrant(models.Model):
    barrier = models.ForeignKey(Barrier, on_delete=models.CASCADE, related_name="grants")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="barrier_grants",
    )
    email = models.EmailField(help_text="Email, по которому выдан доступ")
    granted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="barrier_grants_given",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["barrier", "user"], name="uniq_barrier_grant_user"),
        ]

    def __str__(self):
        return f"Grant barrier={self.barrier_id} user={self.user_id}"


class BarrierOpenRequest(models.Model):
    STATUS_PENDING = "pending"
    STATUS_CLAIMED = "claimed"
    STATUS_DONE = "done"
    STATUS_FAILED = "failed"
    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_CLAIMED, "Claimed"),
        (STATUS_DONE, "Done"),
        (STATUS_FAILED, "Failed"),
    ]

    barrier = models.ForeignKey(Barrier, on_delete=models.CASCADE, related_name="open_requests")
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="barrier_open_requests",
    )
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default=STATUS_PENDING, db_index=True)
    error = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    claimed_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Open#{self.pk} barrier={self.barrier_id} {self.status}"
