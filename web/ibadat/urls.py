from django.contrib import admin
from django.urls import include, path

admin.site.site_header = "ইবাদত — অ্যাডমিন"
admin.site.site_title = "ইবাদত"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("core.urls")),
]
