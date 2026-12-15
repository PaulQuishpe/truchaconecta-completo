-- =====================================================================
-- TruchaConecta · Cambios de las semanas 6 y 7 (se puede ejecutar varias veces)
-- Lo aplica "npm run migrar", o pégalo en Supabase → SQL Editor → Run
-- (después de esquema_backend.sql).
-- =====================================================================

-- Semana 6 · refresh tokens vigentes (rotación: cada uno se usa UNA sola vez)
create table if not exists trucha.sesiones_refresh (
  jti uuid primary key,
  usuario_id uuid not null references trucha.usuarios(id) on delete cascade,
  expira_en timestamptz not null,
  creado_en timestamptz not null default now()
);
create index if not exists sesiones_refresh_usuario_idx on trucha.sesiones_refresh (usuario_id);

-- Semana 6 · búsqueda sin distinguir mayúsculas en el código del lote
create index if not exists lotes_codigo_upper_idx on trucha.lotes (upper(codigo));

-- Semana 7 · foto del lote (la base guarda solo la RUTA del archivo, no la imagen)
alter table trucha.lotes add column if not exists foto_path text;

-- Semana 7 · punto GPS de entrega de la reserva ("Usar mi ubicación")
alter table trucha.reservas add column if not exists latitud double precision
  check (latitud between -90 and 90);
alter table trucha.reservas add column if not exists longitud double precision
  check (longitud between -180 and 180);

-- RLS: con RLS activo y SIN políticas, la API pública de Supabase no ve ninguna fila.
-- Solo entra el servidor, que se conecta como dueño de las tablas.
alter table trucha.sesiones_refresh enable row level security;
