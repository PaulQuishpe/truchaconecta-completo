# TruchaConecta

App móvil para **vender y reservar alevines de trucha arcoíris**. El importador (administrador)
registra cada **importación** de ovas y publica **ventas de alevines**; la app avisa a los
criaderos, ellos reservan y, **15 días antes de la entrega**, confirman fecha, lugar y forma de pago.

### Cómo funciona

1. **Importación** (solo admin): país, proveedor, fecha de llegada, ovas, costo, certificado y
   documentos. Cuando eclosionan se anotan los **alevines obtenidos** → la app calcula la **mortalidad**.
2. **Venta de alevines** (admin): sale de una importación; talla, cantidad, precio, mínimo por reserva,
   fecha tentativa de entrega y punto de retiro. Al publicarla se **avisa a todos los criaderos**
   (bandeja de avisos + notificación push).
3. **Reserva** (criadero): aparta alevines al instante (≥ mínimo, ≤ disponible). Puede cambiar la
   cantidad o cancelar **mientras no confirme**.
4. **Confirmación** (15 días antes, la app lo recuerda): fecha, entrega **en su criadero (GPS)** o
   **retiro en punto**, y forma de pago (transferencia, anticipo y saldo, contra entrega o tarjeta).
   Con transferencia o anticipo se adjunta el comprobante.
5. **Prioridad**: primero los confirmados (en orden de confirmación) y luego los pendientes. Si por
   mortalidad el admin baja la cantidad, el panel muestra quién recibe completo, parcial o nada.
6. **Pagos y entrega** (admin): registra lo recibido (anticipo, saldo…) y marca *En camino* /
   *Entregada*; el criadero recibe un aviso en cada paso.
7. **Historiales**: el admin ve importaciones y ventas (vendidos, entregados, cobrado, saldos,
   mortalidad; filtros por fechas y criadero); cada criadero ve sus compras y los totales del año.

Programación Móvil · Instituto Superior Tecnológico Yavirac · Período 2026-2 · Entrega final

![Ciclo de vida: ova, ova ojada, alevín con saco vitelino y alevín](docs/imagenes/ciclo-vida.png)

## Integrantes

| Integrante | Rol |
|---|---|
| Bryan Paul Carrión Ceballos | App (front) · documentación |
| Marlon Joel Moreno Gualotuña | Video · pruebas |
| Paul Alexander Quishpe Correa | API (back) · base de datos · despliegue en la nube |

**Equipo 1 · TruchaConecta**

## Probar sin instalar nada (nube)

| Qué | Dónde |
|---|---|
| APK para Android (v1.1.0) | <https://github.com/PaulQuishpe/truchaconecta-completo/releases/tag/v1.1.0> |
| API publicada por HTTPS | <https://truchaconecta-api.onrender.com/api/salud/> · Swagger: <https://truchaconecta-api.onrender.com/api/docs/> |
| Administrador de prueba | `admin1@truchaconecta.ec` / `trucha12345` |
| Criadero de prueba | Crear una cuenta desde la app: **🐟 Criadero → Crea tu cuenta** |

El servidor gratuito se duerme tras 15 minutos sin uso: la primera vez la app puede tardar hasta
un minuto en responder mientras se despierta (lo avisa en pantalla).

## Estructura por capas

```
truchaconecta/
├── front/                  CAPA DE PRESENTACIÓN · app React Native (Expo SDK 58, TypeScript)
│   ├── src/app/            rutas con Expo Router: (auth) login/registro · (app) pestañas por rol y pantallas
│   ├── src/modules/        auth, ventas, reservas, importaciones, historial, avisos, perifericos
│   │                       → cada uno: domain / application / infrastructure / presentation
│   ├── src/core/api/       cliente HTTP, JWT en SecureStore, renovación automática del token
│   └── assets/imagenes/    ilustraciones de ovas, ova ojada, alevines, truchas y fondo de agua
├── back/                   CAPA DE NEGOCIO · API Django REST Framework (Dockerfile propio)
│   ├── config/             settings.py (bcrypt, JWT, throttling, HTTPS), urls.py
│   └── apps/               nucleo, cuentas, importaciones, lotes (ventas), reservas, avisos →
│                           models / interfaces / repositories / services / serializers / controllers / tests
├── bd/                     CAPA DE DATOS · PostgreSQL 17
│   ├── init/               configuración inicial del contenedor (zona horaria, extensiones)
│   ├── esquema/            esquema de referencia (generado tras las migraciones)
│   ├── seed/               demo.json: 3 criaderos, 3 importaciones, 6 ventas con foto y 10 reservas
│   └── scripts/            respaldar, restaurar y consultas de evidencia (bcrypt, RLS)
├── docs/                   arquitectura, análisis económico, declaración de IA, imágenes
├── docker-compose.yml      levanta bd + back + avisos (y el túnel HTTPS opcional)
├── .env.example            variables de Docker (copiar a .env, que NO se versiona)
└── preparar_env.py         crea .env con claves aleatorias
```

![Arquitectura](docs/arquitectura/arquitectura.png)

Capturas de la app funcionando con los datos de demostración: `docs/capturas-app/`.

## Cómo ejecutarlo

### 1 · Base de datos y API con Docker

Requisitos: Docker Desktop y Python 3 (solo para `preparar_env.py`).

```bash
python preparar_env.py          # crea .env con claves aleatorias e imprime los usuarios de prueba
docker compose up --build       # bd (PostgreSQL) + back (Django) + avisos: migra, crea admin y carga la demo
```

- Swagger: <http://localhost:8000/api/docs/> (en el celular: `http://IP-DEL-PC:8000/api/docs/`).
- Panel: <http://localhost:8000/admin/>.
- Base de datos: `localhost:5433` (usuario y clave en `.env`) para pgAdmin o DBeaver.
- El servicio `avisos` envía cada hora el recordatorio «Confirma tu reserva» (15 días antes).
- **HTTPS:** `docker compose --profile https up` y luego `docker compose logs tunel` muestra una
  dirección `https://xxxx.trycloudflare.com`. Esa es la URL que va en `front/eas.json` para el APK.

### 2 · App

```bash
cd front
npm install
cp .env.example .env            # EXPO_PUBLIC_API_URL=http://IP-DEL-PC:8000/api  (o la URL https del túnel + /api)
npx tsc --noEmit                # sin errores
npm test                        # 93 pruebas unitarias en verde
npx expo start -c               # Expo Go, misma Wi-Fi
```

### 2b · Usar la app en el COMPUTADOR (sin celular)

Con Docker corriendo, en otra terminal:

```bash
cd front
npm run web                     # abre http://localhost:8081 en el navegador
```

En el computador la app se ve como una columna centrada y se conecta sola a `http://localhost:8000/api`
(no hace falta la IP). Funciona todo: reservar, confirmar, publicar ventas, importaciones e historial.
Lo único que no hay en el navegador son las notificaciones push (los avisos sí aparecen en «Avisos»).

### Diseño pensado para el usuario

| Color del botón | Significa | Ejemplos |
|---|---|---|
| 🟦 Azul | avanzar / abrir | Siguiente, Nueva importación |
| 🟩 Verde | confirmar / terminar algo | Publicar y avisar, Reservar, Confirmar, Entregada |
| 🟧 Naranja | requiere tu atención | Confirmar ahora |
| ⬜ Celeste | acción secundaria | Editar, Compartir, Atrás |
| 🟥 Rojo | cancelar / salir | Cancelar reserva, Terminar venta, Cerrar sesión |

- **Administrador:** la pestaña **Inicio** muestra sus pendientes (entregas de la semana, reservas sin confirmar, cobros, importaciones sin alevines) con botones de un toque: ✅ Entregada · 💵 Pagó todo · 📞 Llamar.
- **Importación → venta en un solo recorrido:** al guardar una importación la app pregunta «¿Publicar la venta ahora?».
- **Formularios por pasos** (venta: 4 pasos; confirmar reserva: 3 pasos) con valores sugeridos y **calendario** para las fechas.
- **Criadero:** botón «Reservar» en la misma tarjeta, cantidades rápidas (5.000 · 10.000 · 20.000 · Todo) y aviso naranja «Confirma tu reserva».
- **Bienvenida** de 3 pantallas la primera vez (se puede ver de nuevo en Perfil).
- **Nunca un botón que no hace nada:** si no se puede usar, se ve gris y dice por qué.
- **Cierre por inactividad (1 min)** con aviso «¿Sigues ahí?» 15 s antes, para no perder lo escrito.

### 2c · En la NUBE + APK independiente (sin la computadora encendida)

Servidor en **Render** (gratis), base de datos en **Neon** (gratis) y **APK** con EAS Build.
Paso a paso completo: **[docs/despliegue-nube-y-apk.md](docs/despliegue-nube-y-apk.md)**.
Archivos involucrados: `render.yaml`, `.github/workflows/recordatorios.yml`, `front/eas.json`,
`back/apps/nucleo/archivos.py` (fotos y comprobantes dentro de PostgreSQL con `ALMACEN_ARCHIVOS=bd`).

### 3 · APK y notificaciones push

```bash
npm install -g eas-cli && eas login
eas init                        # crea el proyecto EAS: su projectId habilita las notificaciones push
# front/eas.json → preview.env.EXPO_PUBLIC_API_URL = "https://xxxx.trycloudflare.com/api"
eas build --platform android --profile preview
```

### 4 · Pruebas de la API

```bash
cd back && pip install -r requirements.txt && python manage.py test     # 84 pruebas
```

## Usuarios de prueba

Los crea el contenedor `back` al arrancar. Las contraseñas **no están en el repositorio**:
`preparar_env.py` las genera, las muestra en pantalla y quedan en `.env`.

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador (importador) | `admin@truchaconecta.ec` | `ADMIN_PASSWORD` de `.env` |
| Criadero · Criadero Río Blanco | `ana@criadero.ec` | `DEMO_PASSWORD` de `.env` |
| Criadero · Truchas El Páramo | `luis@criadero.ec` | `DEMO_PASSWORD` de `.env` |
| Criadero · Granja Los Andes | `maria@criadero.ec` | `DEMO_PASSWORD` de `.env` |

Con la demo, Ana tiene una reserva **pendiente** (ALV-2027-001), una **confirmada con anticipo**
(ALV-2027-002, prioridad #2) y 3 compras entregadas en su historial.

## API (Swagger en `/api/docs/`)

| Ruta | Qué hace |
|---|---|
| `POST /api/auth/registro/` · `token/` · `token/refrescar/` · `logout/` | Cuentas y JWT |
| `GET/POST /api/importaciones/` · `/<id>/` · `/<id>/ventas/` · `/<id>/documentos/` | Importaciones (admin) |
| `GET/POST /api/lotes/` · `/<id>/` · `/<id>/foto/` | Ventas de alevines (publicar: admin) |
| `GET/POST /api/reservas/` · `PATCH /<id>/` · `POST /<id>/confirmar/` | Reservar, cambiar, cancelar, confirmar |
| `POST /api/reservas/<id>/pagos/` · `GET /api/reservas/entregas/<venta>/` | Pagos y orden de entrega (admin) |
| `GET /api/historial/compras/` · `ventas/` · `criaderos/` | Historiales |
| `GET /api/avisos/` · `POST dispositivos/` | Bandeja y registro del celular para push |

## Seguridad (sección 4 de la guía)

| Medida | Dónde | Cómo demostrarlo |
|---|---|---|
| Contraseñas con bcrypt | `back/config/settings.py` → `PASSWORD_HASHERS` | `bd/scripts/verificar_seguridad.sql`: `bcrypt_sha256$$2b$12$…` |
| Secretos fuera del repo | `.env` en `.gitignore`; `.env.example` versionado | `git ls-files | grep .env` solo muestra `.env.example` |
| Roles y permisos | `apps/*/services` + permisos DRF | Criadero → `GET /api/importaciones/` = 403; reserva ajena = 404 |
| Validación en la API | serializadores y servicios | Datos inválidos → 400 con `{campo: [mensaje]}` |
| Bloqueo por intentos | `back/apps/cuentas/bloqueo.py` | 5 claves malas → 429 «bloqueado 15 min», aun con la clave correcta |
| Tokens protegidos | `front/src/core/api/almacenSeguro.ts` | SecureStore; access 15 min, refresh 7 días con rotación |
| Cierre por inactividad | `front/src/modules/auth/presentation/components/VigilanteInactividad.tsx` | `EXPO_PUBLIC_INACTIVIDAD_MIN=1` y esperar 1 min |
| HTTPS | servicio `tunel` de `docker-compose.yml` | Abrir `https://xxxx.trycloudflare.com/api/docs/` |

## Uso de IA

Cada commit lleva la línea `IA: <herramienta>` o `IA: ninguna`. El detalle está en `docs/declaracion-ia-A3.md`.

```bash
git commit -m "Agrega cierre por inactividad" -m "IA: Claude (Anthropic)"
```

Las ilustraciones de `front/assets/imagenes/` son originales, dibujadas con código para este proyecto.
