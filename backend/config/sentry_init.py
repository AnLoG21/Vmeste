"""Optional Sentry for Django (enabled when SENTRY_DSN is set)."""

from __future__ import annotations

import os


# Roughly matches former send_default_pii=False (removed in sentry-sdk 3.x).
_DATA_COLLECTION_NO_PII = {
    "user_info": False,
    "http_bodies": [],
    "graphql": {
        "document": False,
        "variables": False,
    },
    "gen_ai": {
        "inputs": False,
        "outputs": False,
    },
    "mcp": {
        "inputs": False,
        "outputs": False,
    },
    "database_query_data": False,
    "queues": False,
    "http_headers": {
        "request": {
            "mode": "denylist",
            "terms": ["forwarded", "-ip", "remote-", "via", "-user"],
        },
    },
    "cookies": {
        "mode": "denylist",
        "terms": ["forwarded", "-ip", "remote-", "via", "-user"],
    },
    "url_query_params": {
        "mode": "denylist",
        "terms": ["forwarded", "-ip", "remote-", "via", "-user"],
    },
}


def init_sentry() -> None:
    dsn = (os.environ.get("SENTRY_DSN") or "").strip()
    if not dsn:
        return
    import sentry_sdk
    from sentry_sdk.integrations.celery import CeleryIntegration
    from sentry_sdk.integrations.django import DjangoIntegration

    traces = float(os.environ.get("SENTRY_TRACES_SAMPLE_RATE", "0.05") or "0.05")
    sentry_sdk.init(
        dsn=dsn,
        integrations=[DjangoIntegration(), CeleryIntegration()],
        traces_sample_rate=traces,
        data_collection=_DATA_COLLECTION_NO_PII,
        environment=os.environ.get("SENTRY_ENVIRONMENT", "production"),
    )
