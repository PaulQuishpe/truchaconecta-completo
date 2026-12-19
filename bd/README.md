# bd · Capa de datos (PostgreSQL 17)

El contenedor `bd` de `docker-compose.yml` usa esta carpeta. **Las tablas no se crean a mano**:
las crean las migraciones de Django (`back/apps/*/migrations`) cuando arranca el contenedor `back`.

| Carpeta | Para qué |
|---|---|
| `init/` | Se ejecuta una sola vez con el volumen vacío: zona horaria y extensión `unaccent` |
| `esquema/esquema_referencia.sql` | Foto del esquema después de migrar (para revisar y para el PDF) |
| `seed/` | `demo.json`: 3 criaderos, 3 importaciones, 6 ventas de alevines (con foto) y 10 reservas |
| `scripts/` | `respaldar.sh`, `restaurar.sh` y `verificar_seguridad.sql` (evidencia de bcrypt y RLS) |

## Modelo de datos

```mermaid
erDiagram
    importaciones_importacion ||--o{ lotes_lote : "de ella salen ventas"
    importaciones_importacion ||--o{ importaciones_documentoimportacion : "documentos"
    lotes_lote ||--o{ reservas_reserva : "se reserva en"
    auth_user ||--|| cuentas_perfil : "tiene"
    auth_user ||--o{ reservas_reserva : "hace (dueño)"
    auth_user ||--o{ avisos_aviso : "recibe"
    auth_user ||--o{ avisos_dispositivopush : "celulares"

    importaciones_importacion { uuid id PK  string codigo "IMP-2026-04"  string pais  string proveedor  date fecha_llegada  int cantidad_ovas  int alevines_obtenidos "mortalidad = ovas - obtenidos"  decimal costo }
    lotes_lote { uuid id PK  uuid importacion_id FK  string codigo "ALV-2027-002"  string talla  int cantidad_total  int cantidad_minima  decimal precio_unitario  date fecha_entrega "tentativa"  string estado "abierta|cerrada" }
    reservas_reserva { uuid id PK  int usuario_id FK  uuid lote_id FK  int cantidad  decimal total  decimal monto_pagado  string estado "pendiente|confirmada|en_camino|entregada|cancelada"  datetime confirmada_en "prioridad"  string forma_entrega  string metodo_pago }
    avisos_aviso { int id PK  int usuario_id FK  string tipo  string titulo  bool leido }
    cuentas_perfil { int usuario_id FK  string rol "admin|negociante"  string negocio }
```

## Comandos útiles

```bash
docker compose exec bd psql -U truchaconecta -d truchaconecta          # consola SQL
docker compose exec -T bd psql -U truchaconecta -d truchaconecta < bd/scripts/verificar_seguridad.sql
sh bd/scripts/respaldar.sh                                             # crea bd/respaldos/*.sql
docker compose down -v                                                 # BORRA la base (volumen) para empezar de cero
```

Las fotos de `seed/fotos/` son las mismas ilustraciones originales de la app (ovas ojadas y alevines).
Para usar fotos reales, reemplázalas con el mismo nombre.
