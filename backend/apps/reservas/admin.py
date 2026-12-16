from django.contrib import admin

from apps.reservas.models import Reserva


@admin.register(Reserva)
class ReservaAdmin(admin.ModelAdmin):
    list_display = ["lote", "usuario", "cantidad", "total", "metodo_pago", "estado", "creado_en"]
    list_filter = ["estado", "metodo_pago"]
    search_fields = ["lote__codigo", "usuario__email"]
