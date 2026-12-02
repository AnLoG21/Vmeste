"""Who may own / administer the barrier microservice."""

# Keep in sync with frontend/src/barrier/barrierAccess.js
OWNER_USERNAMES = {"a.loginov150"}


def user_is_barrier_owner(user) -> bool:
    if not user or not getattr(user, "is_authenticated", False):
        return False
    username = str(getattr(user, "username", "") or "").strip().lower()
    return username in OWNER_USERNAMES


def user_can_see_barrier_app(user) -> bool:
    """Owner always; others only if they have at least one grant (checked in views too)."""
    if user_is_barrier_owner(user):
        return True
    if not user or not getattr(user, "is_authenticated", False):
        return False
    from .models import BarrierGrant

    return BarrierGrant.objects.filter(user=user, barrier__is_active=True).exists()
