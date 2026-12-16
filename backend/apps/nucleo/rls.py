"""Seguridad a nivel de filas (RLS) automática.

TEORÍA — Supabase publica una API REST que podría leer las tablas directamente con la clave
pública. Con RLS ACTIVO y SIN políticas, esa API no ve ninguna fila. Este servidor sí puede,
porque se conecta como dueño de las tablas.

Se engancha a la señal post_migrate: después de cada "migrate" se activa RLS en TODAS las
tablas del esquema public, incluso en las que se agreguen en el futuro.
"""
from django.db import connections


def activar_rls(sender=None, using="default", **kwargs):
    """Activa RLS en cada tabla del esquema public.

    sender: la aplicación que emitió la señal (no se usa).
    using: nombre de la conexión a la base de datos que se acaba de migrar.
    """
    conexion = connections[using]

    # Las pruebas usan SQLite en memoria, que no conoce RLS: no hay nada que hacer.
    if conexion.vendor != "postgresql":
        return

    with conexion.cursor() as cursor:
        for tabla in conexion.introspection.table_names(cursor):
            # quote_name protege el nombre de la tabla (evita errores y inyección SQL).
            # ENABLE ROW LEVEL SECURITY es idempotente: repetirlo no causa problemas.
            cursor.execute(f"ALTER TABLE {conexion.ops.quote_name(tabla)} ENABLE ROW LEVEL SECURITY")
