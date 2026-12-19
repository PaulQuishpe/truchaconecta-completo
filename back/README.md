# back · Capa de negocio (API)

Django 6 + Django REST Framework + SimpleJWT. Cada app de `apps/` sigue las capas
`models → interfaces → repositories → services → serializers → controllers`, con su `contenedor.py`
(inyección de dependencias) y `tests/`.

- Con Docker: lo levanta `docker compose up` desde la raíz (ver `Dockerfile` y `docker-entrypoint.sh`).
- Sin Docker: `pip install -r requirements.txt`, `cp .env.example .env`, `python manage.py migrate`,
  `python manage.py crear_admin`, `python manage.py cargar_demo`, `python manage.py runserver 0.0.0.0:8000`.
- Comandos propios: `crear_admin`, `cargar_demo` (bd/seed/demo.json) y `enviar_recordatorios`
  (aviso «Confirma tu reserva» 15 días antes; en Docker lo corre el servicio `avisos` cada hora).
- Pruebas: `python manage.py test` (63).
