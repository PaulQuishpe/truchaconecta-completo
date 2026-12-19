from django.contrib import admin

from apps.lotes.models import Lote


@admin.register(Lote)
class LoteAdmin(admin.ModelAdmin):
    list_display = ["codigo", "importacion", "talla", "cantidad_total", "precio_unitario", "fecha_entrega", "estado"]
    list_filter = ["estado"]
    search_fields = ["codigo", "producto", "talla"]
