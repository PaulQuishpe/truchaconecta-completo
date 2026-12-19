-- Se ejecuta UNA sola vez, cuando el volumen de PostgreSQL está vacío (primer "docker compose up").
-- Las TABLAS no se crean aquí: las crea Django con sus migraciones (python manage.py migrate),
-- tal como pide la guía ("esquema por migraciones").

-- Zona horaria de Ecuador para las fechas que se vean desde pgAdmin (sirve con cualquier POSTGRES_DB).
DO $$
BEGIN
  EXECUTE format('ALTER DATABASE %I SET timezone TO %L', current_database(), 'America/Guayaquil');
END
$$;

-- Búsquedas sin tildes (opcional, útil para consultas manuales: unaccent('Alevín') = 'Alevin').
CREATE EXTENSION IF NOT EXISTS unaccent;
