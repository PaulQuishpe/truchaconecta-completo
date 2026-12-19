-- Evidencias para la defensa (abre la base con pgAdmin/DBeaver en localhost:5433 o con:
--   docker compose exec bd psql -U truchaconecta -d truchaconecta -f /dev/stdin < bd/scripts/verificar_seguridad.sql

-- 1) Contraseñas con bcrypt: todas deben empezar por "bcrypt_sha256$$2b$12$". Ninguna en texto plano.
SELECT username, left(password, 28) AS hash_bcrypt FROM auth_user ORDER BY id;

-- 2) RLS activo en todas las tablas (la API REST pública de Supabase no ve filas).
SELECT relname AS tabla, relrowsecurity AS rls FROM pg_class
WHERE relnamespace = 'public'::regnamespace AND relkind = 'r' ORDER BY 1;

-- 3) Lotes y reservas de demostración.
SELECT codigo, producto, estado, cantidad_total FROM lotes_lote ORDER BY codigo;
SELECT r.id, u.username AS negociante, r.cantidad, r.estado FROM reservas_reserva r
JOIN auth_user u ON u.id = r.usuario_id ORDER BY r.creado_en DESC;
