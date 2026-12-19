#!/bin/sh
# Arranque del contenedor "back": migraciones -> administrador -> datos demo -> servidor.
set -e

echo "==> Migraciones (el esquema de la base se crea SOLO con migraciones de Django)"
python manage.py migrate --noinput

echo "==> Cuenta de administrador (ADMIN_EMAIL / ADMIN_PASSWORD del .env)"
python manage.py crear_admin

if [ "${CARGAR_DEMO:-True}" = "True" ]; then
  echo "==> Datos de demostración (bd/seed)"
  python manage.py cargar_demo
fi

python manage.py collectstatic --noinput >/dev/null

echo "==> API lista en el puerto ${PORT:-8000} (/api/docs/)"
# UN proceso con varios hilos: el contador de bloqueo por intentos fallidos vive en su memoria.
exec gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 1 --threads 8 --timeout 60 --access-logfile -
