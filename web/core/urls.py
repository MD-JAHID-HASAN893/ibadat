from django.urls import path

from . import views

urlpatterns = [
    path("", views.index, name="index"),
    path("manifest.webmanifest", views.manifest, name="manifest"),
    path("sw.js", views.service_worker, name="sw"),
    path("api/duas/", views.api_duas, name="api_duas"),
]
