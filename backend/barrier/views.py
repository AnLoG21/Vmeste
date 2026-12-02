from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .access import user_can_see_barrier_app, user_is_barrier_owner
from .models import Barrier, BarrierGrant, BarrierOpenRequest
from .serializers import (
    BarrierCreateSerializer,
    BarrierGrantCreateSerializer,
    BarrierGrantSerializer,
    BarrierOpenRequestSerializer,
    BarrierSerializer,
)

User = get_user_model()

STALE_PENDING_SEC = 120


def _user_can_open(user, barrier: Barrier) -> bool:
    if not user or not user.is_authenticated:
        return False
    if barrier.owner_id == user.id:
        return True
    return BarrierGrant.objects.filter(barrier=barrier, user=user).exists()


class BarrierAccessView(APIView):
    """Hub visibility: owner always; guests if they have a grant."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        is_owner = user_is_barrier_owner(request.user)
        has_grant = BarrierGrant.objects.filter(user=request.user, barrier__is_active=True).exists()
        return Response(
            {
                "can_access": is_owner or has_grant,
                "is_owner": is_owner,
            }
        )


class BarrierListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not user_can_see_barrier_app(request.user) and not user_is_barrier_owner(request.user):
            # Soft: empty list if no grants yet (hub hidden via /access/)
            qs = Barrier.objects.none()
        else:
            qs = (
                Barrier.objects.filter(is_active=True)
                .filter(Q(owner=request.user) | Q(grants__user=request.user))
                .distinct()
                .order_by("-created_at")
            )
        return Response(BarrierSerializer(qs, many=True, context={"request": request}).data)

    def post(self, request):
        if not user_is_barrier_owner(request.user):
            return Response(
                {"detail": "Создавать шлагбаум может только владелец сервиса."},
                status=status.HTTP_403_FORBIDDEN,
            )
        ser = BarrierCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        name = (ser.validated_data.get("name") or "Шлагбаум").strip()[:120] or "Шлагбаум"
        barrier = Barrier.objects.create(
            owner=request.user,
            name=name,
            dial_number=ser.validated_data["dial_number"],
        )
        return Response(
            BarrierSerializer(barrier, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class BarrierDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk: int):
        if not user_is_barrier_owner(request.user):
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        try:
            barrier = Barrier.objects.get(pk=pk, owner=request.user)
        except Barrier.DoesNotExist:
            return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        if "name" in request.data:
            name = str(request.data.get("name") or "").strip()[:120]
            if name:
                barrier.name = name
        if "dial_number" in request.data:
            ser = BarrierCreateSerializer(
                data={"dial_number": request.data.get("dial_number"), "name": barrier.name}
            )
            ser.is_valid(raise_exception=True)
            barrier.dial_number = ser.validated_data["dial_number"]
        if "is_active" in request.data:
            barrier.is_active = bool(request.data.get("is_active"))
        barrier.save()
        return Response(BarrierSerializer(barrier, context={"request": request}).data)

    def delete(self, request, pk: int):
        if not user_is_barrier_owner(request.user):
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        deleted, _ = Barrier.objects.filter(pk=pk, owner=request.user).delete()
        if not deleted:
            return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)


class BarrierGrantListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk: int):
        if not user_is_barrier_owner(request.user):
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        try:
            barrier = Barrier.objects.get(pk=pk, owner=request.user)
        except Barrier.DoesNotExist:
            return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        grants = barrier.grants.select_related("user").all()
        return Response(BarrierGrantSerializer(grants, many=True).data)

    def post(self, request, pk: int):
        if not user_is_barrier_owner(request.user):
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        try:
            barrier = Barrier.objects.get(pk=pk, owner=request.user)
        except Barrier.DoesNotExist:
            return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        ser = BarrierGrantCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        email = ser.validated_data["email"].strip().lower()
        try:
            grantee = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return Response(
                {"detail": "Пользователь с такой почтой не зарегистрирован во Вместе."},
                status=status.HTTP_404_NOT_FOUND,
            )
        if grantee.id == request.user.id:
            return Response({"detail": "Нельзя выдать доступ самому себе."}, status=status.HTTP_400_BAD_REQUEST)
        grant, created = BarrierGrant.objects.get_or_create(
            barrier=barrier,
            user=grantee,
            defaults={"email": email, "granted_by": request.user},
        )
        if not created:
            grant.email = email
            grant.granted_by = request.user
            grant.save(update_fields=["email", "granted_by"])
        return Response(
            BarrierGrantSerializer(grant).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class BarrierGrantDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk: int, grant_id: int):
        if not user_is_barrier_owner(request.user):
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        deleted, _ = BarrierGrant.objects.filter(pk=grant_id, barrier_id=pk, barrier__owner=request.user).delete()
        if not deleted:
            return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)


class BarrierOpenView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk: int):
        try:
            barrier = Barrier.objects.get(pk=pk, is_active=True)
        except Barrier.DoesNotExist:
            return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        if not _user_can_open(request.user, barrier):
            return Response({"detail": "Нет доступа к этому шлагбауму."}, status=status.HTTP_403_FORBIDDEN)

        # One pending per barrier — latest wins
        BarrierOpenRequest.objects.filter(
            barrier=barrier,
            status=BarrierOpenRequest.STATUS_PENDING,
        ).update(
            status=BarrierOpenRequest.STATUS_DONE,
            finished_at=timezone.now(),
            error="superseded",
        )
        job = BarrierOpenRequest.objects.create(barrier=barrier, requested_by=request.user)

        try:
            from notifications.push import notify_users

            notify_users(
                [barrier.owner_id],
                kind="barrier_open",
                title="Шлагбаум",
                body=f"Открыть: {barrier.name}",
                payload={
                    "view": "barrier",
                    "request_id": job.id,
                    "barrier_id": barrier.id,
                    "dial_number": barrier.dial_number,
                },
                inbox=False,
                # Data-only: Android delivers to MessagingService in background → auto-dial.
                data_only=True,
            )
        except Exception:
            pass

        return Response(BarrierOpenRequestSerializer(job).data, status=status.HTTP_201_CREATED)


class BarrierOpenNextView(APIView):
    """Owner phone polls this to claim the next dial job."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not user_is_barrier_owner(request.user):
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        cutoff = timezone.now() - timedelta(seconds=STALE_PENDING_SEC)
        BarrierOpenRequest.objects.filter(
            barrier__owner=request.user,
            status=BarrierOpenRequest.STATUS_PENDING,
            created_at__lt=cutoff,
        ).update(
            status=BarrierOpenRequest.STATUS_FAILED,
            finished_at=timezone.now(),
            error="stale",
        )
        BarrierOpenRequest.objects.filter(
            barrier__owner=request.user,
            status=BarrierOpenRequest.STATUS_CLAIMED,
            claimed_at__lt=cutoff,
        ).update(
            status=BarrierOpenRequest.STATUS_FAILED,
            finished_at=timezone.now(),
            error="stale_claim",
        )
        job = (
            BarrierOpenRequest.objects.filter(
                barrier__owner=request.user,
                barrier__is_active=True,
                status=BarrierOpenRequest.STATUS_PENDING,
            )
            .select_related("barrier", "requested_by")
            .order_by("created_at")
            .first()
        )
        if not job:
            return Response({"job": None})
        job.status = BarrierOpenRequest.STATUS_CLAIMED
        job.claimed_at = timezone.now()
        job.save(update_fields=["status", "claimed_at", "updated_at"])
        return Response({"job": BarrierOpenRequestSerializer(job).data})


class BarrierOpenAckView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk: int):
        if not user_is_barrier_owner(request.user):
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
        try:
            job = BarrierOpenRequest.objects.select_related("barrier").get(
                pk=pk, barrier__owner=request.user
            )
        except BarrierOpenRequest.DoesNotExist:
            return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        ok = bool(request.data.get("ok", True))
        job.status = BarrierOpenRequest.STATUS_DONE if ok else BarrierOpenRequest.STATUS_FAILED
        job.error = "" if ok else str(request.data.get("error") or "failed")[:500]
        job.finished_at = timezone.now()
        job.save(update_fields=["status", "error", "finished_at", "updated_at"])
        return Response(BarrierOpenRequestSerializer(job).data)


class BarrierOpenLatestView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        q = BarrierOpenRequest.objects.filter(
            Q(requested_by=request.user) | Q(barrier__owner=request.user)
        ).select_related("barrier", "requested_by")
        job = q.order_by("-created_at").first()
        return Response({"job": BarrierOpenRequestSerializer(job).data if job else None})
