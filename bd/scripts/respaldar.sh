#!/bin/sh
# Copia de seguridad de la base de Docker en bd/respaldos/ (no se sube a git).
# Uso (desde la raíz del proyecto):  sh bd/scripts/respaldar.sh
set -e
mkdir -p bd/respaldos
ARCHIVO="bd/respaldos/truchaconecta_$(date +%Y%m%d_%H%M).sql"
docker compose exec -T bd sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner' > "$ARCHIVO"
echo "Respaldo creado: $ARCHIVO"
