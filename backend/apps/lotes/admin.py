from django.contrib import admin

from apps.lotes.models import Lote


@admin.register(Lote)
class LoteAdmin(admin.ModelAdmin):
    list_display = ["codigo", "producto", "cantidad_total", "precio_unitario", "fecha_llegada_estimada", "estado"]
    list_filter = ["estado"]
    search_fields = ["codigo", "producto"]
