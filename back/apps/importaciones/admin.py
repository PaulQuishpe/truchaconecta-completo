from django.contrib import admin

from apps.importaciones.models import DocumentoImportacion, Importacion


class DocumentoEnLinea(admin.TabularInline):
    model = DocumentoImportacion
    extra = 0
    readonly_fields = ["nombre", "tipo", "tamano", "creado_en"]
    exclude = ["ruta"]


@admin.register(Importacion)
class ImportacionAdmin(admin.ModelAdmin):
    list_display = ["codigo", "pais", "proveedor", "fecha_llegada", "cantidad_ovas", "alevines_obtenidos", "costo"]
    search_fields = ["codigo", "pais", "proveedor"]
    inlines = [DocumentoEnLinea]
