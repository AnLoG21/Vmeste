from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework_simplejwt.views import TokenRefreshView

from config.health import health
from users.auth_views import CustomTokenObtainPairView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health, name="health"),
    path("api/auth/token/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/users/", include("users.urls")),
    path("api/catalog/", include("catalog.urls")),
    path("api/booking/", include("booking.urls")),
    path("api/locations/", include("locations.urls")),
    path("api/chat/", include("chat.urls")),
    path("api/notifications/", include("notifications.urls")),
    path("api/reviews/", include("reviews.urls")),
    path("api/subscriptions/", include("subscriptions.urls")),
    path("api/cafe/", include("cafe.urls")),
    path("api/inspections/", include("inspections.urls")),
    path("api/marketplaces/", include("marketplaces.urls")),
    path("api/voice/", include("voice.urls")),
    path("api/vmenu/", include("vmenu.urls")),
    path("api/vmagazine/", include("vmagazine.urls")),
    path("api/vkvartire/", include("vkvartire.urls")),
    path("api/vefire/", include("vefire.urls")),
    path("api/vsayte/", include("vsayte.urls")),
    path("api/vmagnitol/", include("vmagnitol.urls")),
    path("api/barrier/", include("barrier.urls")),
    path("api/moy-nalog/", include("moy_nalog.urls")),
    path("api/shop/", include("shop.urls")),
]

# Media must be reachable in production too (Caddy proxies /media/* here as fallback).
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
