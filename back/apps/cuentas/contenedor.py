"""Punto de ensamblaje (Composition Root) del módulo de cuentas."""
from apps.cuentas.repositories import RepositorioUsuariosDjango
from apps.cuentas.services import ServicioCuentas


def construir_servicio_cuentas():
    return ServicioCuentas(RepositorioUsuariosDjango())
