"""Public health check for load balancer / uptime monitors."""

from __future__ import annotations

import shutil

from django.db import connection
from django.http import JsonResponse
from django.views.decorators.http import require_GET


def _disk_checks(path: str = "/") -> dict:
    """Host/container root filesystem usage (bytes + human GiB)."""
    try:
        usage = shutil.disk_usage(path)
        gib = 1024**3
        free_ratio = (usage.free / usage.total) if usage.total else 0.0
        return {
            "disk_total_bytes": usage.total,
            "disk_used_bytes": usage.used,
            "disk_free_bytes": usage.free,
            "disk_total_gib": round(usage.total / gib, 2),
            "disk_used_gib": round(usage.used / gib, 2),
            "disk_free_gib": round(usage.free / gib, 2),
            "disk_used_pct": round(100.0 * usage.used / usage.total, 1) if usage.total else None,
            # Warn monitors when less than ~2.5 GiB free on a small VPS.
            "disk_ok": usage.free >= int(2.5 * gib) and free_ratio >= 0.08,
        }
    except Exception as exc:
        return {"disk_ok": False, "disk_error": str(exc)[:200]}


@require_GET
def health(request):
    checks = {"db": False}
    try:
        connection.ensure_connection()
        with connection.cursor() as cur:
            cur.execute("SELECT 1")
            cur.fetchone()
        checks["db"] = True
    except Exception as exc:
        checks["db_error"] = str(exc)[:200]

    try:
        from voice.speechkit import speechkit_ready

        checks["speechkit"] = bool(speechkit_ready())
    except Exception:
        checks["speechkit"] = False

    try:
        from voice.asterisk_ami import asterisk_ami_ready

        checks["asterisk_ami"] = bool(asterisk_ami_ready())
    except Exception:
        checks["asterisk_ami"] = False

    checks.update(_disk_checks("/"))

    ok = bool(checks.get("db"))
    return JsonResponse(
        {"status": "ok" if ok else "degraded", "checks": checks},
        status=200 if ok else 503,
    )
