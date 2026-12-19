"""python manage.py cargar_demo

Carga los DATOS DE DEMOSTRACIÓN de bd/seed/demo.json: criaderos de prueba, importaciones, ventas de
alevines con su foto y reservas (con historial de compras, prioridad y pagos). Se puede ejecutar
varias veces: lo que ya existe no se duplica.

La contraseña de los criaderos es DEMO_PASSWORD del .env (nunca se escribe en el repositorio) y se
guarda cifrada con bcrypt como cualquier otra.
"""
import json
import os
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.files import File
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.cuentas.repositories import RepositorioUsuariosDjango
from apps.importaciones.models import Importacion
from apps.lotes.models import Lote
from apps.reservas.models import Reserva
from apps.reservas.services.servicio_reservas import calcular_total


def carpeta_semilla() -> Path:
    # En Docker la carpeta bd/seed se monta en /semilla; en local está junto a back/.
    return Path(os.getenv("SEED_DIR", settings.BASE_DIR.parent / "bd" / "seed"))


def momento(fecha, dias=0):
    return timezone.make_aware(datetime.combine(fecha + timedelta(days=dias), time(9, 0)))


class Command(BaseCommand):
    help = "Carga criaderos, importaciones, ventas y reservas de demostración desde bd/seed/demo.json"

    @transaction.atomic
    def handle(self, *args, **opciones):
        carpeta = carpeta_semilla()
        archivo = carpeta / "demo.json"
        if not archivo.exists():
            raise CommandError(f"No se encontró {archivo} (define SEED_DIR).")
        demo = json.loads(archivo.read_text(encoding="utf-8"))

        usuarios = self._criaderos(demo["criaderos"])
        importaciones = {}
        for dato in demo["importaciones"]:
            dato = {**dato, "fecha_llegada": date.fromisoformat(dato["fecha_llegada"]), "costo": Decimal(dato["costo"])}
            importaciones[dato["codigo"]], _ = Importacion.objects.get_or_create(codigo=dato["codigo"], defaults=dato)

        ventas, nuevas = {}, 0
        for dato in demo["ventas"]:
            dato = dict(dato)
            foto = dato.pop("foto", None)
            dato["importacion"] = importaciones[dato["importacion"]]
            dato["fecha_entrega"] = date.fromisoformat(dato["fecha_entrega"])
            dato["precio_unitario"] = Decimal(dato["precio_unitario"])
            venta, creada = Lote.objects.get_or_create(codigo=dato["codigo"], defaults=dato)
            ventas[venta.codigo] = venta
            if creada:
                nuevas += 1
                ruta = carpeta / "fotos" / foto if foto else None
                if ruta and ruta.exists():
                    with ruta.open("rb") as f:
                        venta.foto.save(ruta.name, File(f), save=True)
        self.stdout.write(self.style.SUCCESS(f"Importaciones: {len(importaciones)} · ventas nuevas: {nuevas}"))

        if not usuarios:
            return
        creadas = 0
        for i, dato in enumerate(demo["reservas"]):
            usuario, venta = usuarios.get(dato["criadero"]), ventas[dato["venta"]]
            if usuario is None or Reserva.objects.filter(usuario=usuario, lote=venta).exists():
                continue
            total = calcular_total(dato["cantidad"], venta.precio_unitario)
            pagado = total if dato.get("pagado") == "total" else Decimal(dato.get("pagado", "0"))
            estado = dato["estado"]
            confirmada = estado != "pendiente"
            reserva = Reserva.objects.create(
                usuario=usuario, lote=venta, cantidad=dato["cantidad"], total=total, monto_pagado=pagado, estado=estado,
                metodo_pago=dato.get("metodo_pago", ""), forma_entrega=dato.get("forma_entrega", ""),
                ubicacion_entrega=(venta.punto_retiro if dato.get("forma_entrega") == "retiro" else "Vía Papallacta km 12") if confirmada else "",
                fecha_entrega_estimada=venta.fecha_entrega if confirmada else None,
                confirmada_en=momento(venta.fecha_entrega, -20 + i) if confirmada else None,
                entregada_en=momento(venta.fecha_entrega) if estado == "entregada" else None,
            )
            Reserva.objects.filter(id=reserva.id).update(creado_en=momento(venta.fecha_entrega, -40 + i))
            creadas += 1
        self.stdout.write(self.style.SUCCESS(f"Reservas de demostración nuevas: {creadas}"))

    def _criaderos(self, lista):
        clave = os.getenv("DEMO_PASSWORD", "")
        if not clave:
            self.stdout.write("DEMO_PASSWORD vacío en .env: no se crean criaderos ni reservas de prueba.")
            return {}
        try:
            validate_password(clave)
        except ValidationError as error:
            raise CommandError("DEMO_PASSWORD no es segura: " + " ".join(error.messages)) from error
        repo, Usuario, usuarios = RepositorioUsuariosDjango(), get_user_model(), {}
        for u in lista:
            if not repo.existe_email(u["email"]):
                repo.crear(u["nombre"], u["email"], clave, u["telefono"], u["negocio"], "negociante")
                self.stdout.write(self.style.SUCCESS(f"Criadero de prueba: {u['email']}"))
            usuarios[u["email"]] = Usuario.objects.get(username=u["email"])
        return usuarios
