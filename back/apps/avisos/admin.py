from django.contrib import admin

from apps.avisos.models import Aviso, DispositivoPush


@admin.register(Aviso)
class AvisoAdmin(admin.ModelAdmin):
    list_display = ["usuario", "tipo", "titulo", "leido", "creado_en"]
    list_filter = ["tipo", "leido"]


@admin.register(DispositivoPush)
class DispositivoAdmin(admin.ModelAdmin):
    list_display = ["usuario", "token", "creado_en"]
