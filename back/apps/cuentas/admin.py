from django.contrib import admin

from apps.cuentas.models import Perfil


@admin.register(Perfil)
class PerfilAdmin(admin.ModelAdmin):
    list_display = ["nombre", "usuario", "negocio", "rol"]
    list_filter = ["rol"]
    search_fields = ["nombre", "usuario__email", "negocio"]
