#!/bin/sh
# Restaura un respaldo en la base de Docker (BORRA los datos actuales).
# Uso:  sh bd/scripts/restaurar.sh bd/respaldos/truchaconecta_AAAAMMDD_HHMM.sql
set -e
[ -f "$1" ] || { echo "Indica el archivo .sql a restaurar"; exit 1; }
docker compose exec -T bd sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"'
docker compose exec -T bd sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$1"
echo "Restaurado: $1"
