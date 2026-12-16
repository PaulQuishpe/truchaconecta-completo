from django.apps import AppConfig


class NucleoConfig(AppConfig):
    name = "apps.nucleo"
    verbose_name = "Núcleo"

    def ready(self):
        """Al arrancar Django se conecta la activación automática de RLS (ver rls.py)."""
        from django.db.models.signals import post_migrate

        from apps.nucleo.rls import activar_rls

        # dispatch_uid evita conectar la misma función dos veces.
        post_migrate.connect(activar_rls, dispatch_uid="nucleo_activar_rls")
