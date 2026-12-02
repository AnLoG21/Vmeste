from django.urls import path

from .views import (
    BarrierAccessView,
    BarrierDetailView,
    BarrierGrantDeleteView,
    BarrierGrantListCreateView,
    BarrierListCreateView,
    BarrierOpenAckView,
    BarrierOpenLatestView,
    BarrierOpenNextView,
    BarrierOpenView,
)

urlpatterns = [
    path("access/", BarrierAccessView.as_view(), name="barrier-access"),
    path("open/next/", BarrierOpenNextView.as_view(), name="barrier-open-next"),
    path("open/latest/", BarrierOpenLatestView.as_view(), name="barrier-open-latest"),
    path("open/<int:pk>/ack/", BarrierOpenAckView.as_view(), name="barrier-open-ack"),
    path("", BarrierListCreateView.as_view(), name="barrier-list-create"),
    path("<int:pk>/", BarrierDetailView.as_view(), name="barrier-detail"),
    path("<int:pk>/grants/", BarrierGrantListCreateView.as_view(), name="barrier-grants"),
    path("<int:pk>/grants/<int:grant_id>/", BarrierGrantDeleteView.as_view(), name="barrier-grant-delete"),
    path("<int:pk>/open/", BarrierOpenView.as_view(), name="barrier-open"),
]
