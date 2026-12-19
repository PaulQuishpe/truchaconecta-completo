"""Modelos compartidos."""
from django.db import models


class ArchivoGuardado(models.Model):
    """Un archivo (foto, comprobante o documento) guardado DENTRO de la base de datos.

    Se usa en la nube (ALMACEN_ARCHIVOS=bd): los servidores gratuitos como Render borran su disco
    en cada reinicio, así que los archivos se pierden si se guardan en carpetas. En Postgres
    quedan seguros y respaldados junto con el resto de los datos.
    """

    nombre = models.CharField(max_length=300, unique=True)  # "comprobantes/<usuario>/<reserva>.jpg"
    contenido = models.BinaryField()
    tamano = models.PositiveIntegerField()
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "archivo_guardado"
        verbose_name = "archivo guardado"
        verbose_name_plural = "archivos guardados"

    def __str__(self):
        return f"{self.nombre} ({self.tamano} bytes)"
