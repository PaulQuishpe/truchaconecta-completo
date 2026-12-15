-- =====================================================================
-- TruchaConecta · Servidor propio · Esquema de la base de datos
-- Funciona en cualquier PostgreSQL (Supabase, local, Neon...).
-- Usa un esquema propio ("trucha"), así que NO choca con otras tablas
-- que ya existan en el proyecto (por ejemplo las del CRUD de la práctica).
-- Supabase → SQL Editor → New query → pega TODO → Run
-- =====================================================================

create schema if not exists trucha;

create table trucha.usuarios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  email text not null unique,
  password_hash text not null,
  telefono text,
  negocio text,
  rol text not null default 'negociante' check (rol in ('admin','negociante')),
  created_at timestamptz not null default now()
);

create table trucha.lotes (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  producto text not null,
  origen text not null default 'España',
  cantidad_total int not null check (cantidad_total > 0),
  precio_unitario numeric(10,4) not null check (precio_unitario > 0),
  fecha_importacion date not null,
  fecha_llegada_estimada date not null,
  estado text not null default 'planificado'
    check (estado in ('planificado','en_transito','recibido','distribuido')),
  doc_sanitaria text,
  created_at timestamptz not null default now(),
  check (fecha_llegada_estimada >= fecha_importacion)
);

create table trucha.reservas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references trucha.usuarios(id),
  lote_id uuid not null references trucha.lotes(id),
  cantidad int not null check (cantidad > 0),
  total numeric(12,2) not null,
  metodo_pago text not null check (metodo_pago in ('transferencia','deposito','efectivo')),
  requiere_factura boolean not null default false,
  factura_nombre text,
  factura_identificacion text,
  factura_email text,
  ubicacion_entrega text not null,
  fecha_entrega_estimada date,
  comprobante_path text,
  estado text not null default 'pendiente'
    check (estado in ('pendiente','confirmada','entregada','cancelada')),
  created_at timestamptz not null default now(),
  check (not requiere_factura
         or (factura_nombre is not null and factura_identificacion is not null and factura_email is not null))
);

create index on trucha.reservas (usuario_id);
create index on trucha.reservas (lote_id);

-- Solo el servidor (conexión directa a la base) puede usar estas tablas:
-- con RLS activado y sin políticas, la API pública de Supabase no ve nada.
alter table trucha.usuarios enable row level security;
alter table trucha.lotes    enable row level security;
alter table trucha.reservas enable row level security;
