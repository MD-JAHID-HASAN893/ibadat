from django.contrib import admin

from .models import Dua


@admin.register(Dua)
class DuaAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "order", "active")
    list_filter = ("category", "active")
    list_editable = ("order", "active")
    search_fields = ("title", "meaning", "pronunciation")
