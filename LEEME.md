# TruchaConecta · Proyecto grupal (semanas 6 y 7)

App móvil para **reservar ovas embrionadas de trucha arcoíris** importadas desde España.
El importador (administrador) registra los lotes; cada criadero (negociante) reserva ovas, indica su
punto de entrega con el GPS y adjunta el comprobante de pago.

- **Backend:** Django 6 + Django REST Framework por capas, Supabase (PostgreSQL), JWT con SimpleJWT.
- **App:** Expo SDK 58 + TypeScript + expo-router, con periféricos del celular.
- Sigue la guía *Ruta Patrimonial – Semanas 6 y 7*; cambia el dominio (sitios → lotes y reservas).

| Integrante | Rol en el grupo |
|---|---|
| (nombre 1) | Coordinador/a · backend |
| (nombre 2) | App · periféricos |
| (nombre 3) | Pruebas · APK · documentación |

![Vista previa](docs/vista-previa/03-lotes.jpg)

## Estructura

```
truchaconecta-completo/
├── backend/                 Django por capas (el que se usa)
│   ├── config/              settings.py, urls.py
│   ├── apps/nucleo/         errores comunes, manejador HTTP, persistencia, imágenes base64, RLS
│   ├── apps/cuentas/        registro, login por correo, refresh, logout, perfil, crear_admin
│   ├── apps/lotes/          CRUD de lotes (administrador), búsqueda, paginación, foto
│   ├── apps/reservas/       reservas privadas por negociante, comprobante con enlace firmado
│   └── scripts/configurar_supabase.py
├── app/                     Expo SDK 58 (módulos auth, lotes, reservas, perifericos)
├── backend-express/         versión anterior en Node/Express (solo referencia)
└── docs/vista-previa/       capturas de referencia (versión web)
```

Cada módulo de Django tiene las capas de la guía: `models → interfaces → repositories → services →
serializers → controllers`, y un `contenedor.py` (raíz de composición).

| En la guía (sitios)             | En TruchaConecta                                                  |
|---------------------------------|-------------------------------------------------------------------|
| `apps/sitios`                   | `apps/lotes` y `apps/reservas`                                    |
| Nombre único por usuario (409)  | Código de lote único, sin distinguir mayúsculas (409 en `codigo`) |
| Sitio ajeno → 404               | Reserva de otro negociante → 404                                  |
| Foto multipart                  | Foto del lote: multipart **o** base64 (la app usa base64)         |
| `coordenada {latitud,longitud}` | `latitud` y `longitud` del punto de entrega de la reserva         |
| `POST /api/auth/token/` con usuario | Con **correo** y contraseña; devuelve también el perfil       |

## 1 · Backend Django

Necesitas Python 3.12 o superior.

```powershell
cd backend
py -3.12 -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env            # macOS/Linux: cp .env.example .env
python scripts/configurar_supabase.py   # pega la cadena del Session pooler; genera DJANGO_SECRET_KEY
python manage.py migrate          # crea las tablas y ACTIVA RLS en todas
python manage.py crear_admin      # cuenta de administrador (ADMIN_EMAIL / ADMIN_PASSWORD del .env)
python manage.py test             # 48 pruebas en verde (SQLite en memoria, no tocan Supabase)
python manage.py runserver 0.0.0.0:8000
```

- Swagger: `http://localhost:8000/api/docs/` (en el celular: `http://IP-DEL-PC:8000/api/docs/`).
  `POST /api/auth/token/` → copia `access` → botón **Authorize**.
- Panel de administración: `http://localhost:8000/admin/` (con la cuenta de `crear_admin`).
- Comprobar RLS en Supabase (SQL Editor):
  `select relname, relrowsecurity from pg_class where relnamespace='public'::regnamespace and relkind='r';`
  → todas en `true`.
- Si toda el aula sale por el mismo router, agrega en `.env`: `THROTTLE_LOGIN=60/min` y `THROTTLE_REGISTRO=60/min`.
- Windows: si el firewall pregunta por Python, permite el acceso en **redes privadas**.

## 2 · App

```powershell
cd app
npm install
copy .env.example .env            # EXPO_PUBLIC_API_URL=http://IP-DEL-PC:8000/api  (con http:// y /api)
npx tsc --noEmit                  # sin errores
npm test                          # 73 pruebas en verde
npx expo start -c                 # escanea el QR con Expo Go (misma Wi-Fi)
```

La IP del PC sale con `ipconfig` (Dirección IPv4 del Wi-Fi). Después de cambiar `.env`, reinicia con `-c`.

## 3 · APK

```powershell
npm install -g eas-cli
eas login
eas init                          # una sola vez
# En eas.json → preview → EXPO_PUBLIC_API_URL: "http://IP-DEL-PC:8000/api"
eas build --platform android --profile preview
```

Descarga el `.apk` con el QR o enlace que muestra EAS, permite «Instalar apps desconocidas» e instálalo.
Si cambia la IP del PC, hay que actualizar `eas.json` y compilar de nuevo.

## 4 · Lista de aceptación (sección 9 de la guía)

Cuentas: el **administrador** (`crear_admin`) para lotes, y dos **negociantes** registrados desde la app.

| #  | Prueba | Resultado esperado |
|----|--------|--------------------|
| 1  | Abrir `http://IP:8000/api/docs/` en el navegador del celular | Carga Swagger |
| 2  | Registrarse como negociante con contraseña segura | Entra a la app |
| 3  | Registrarse con la contraseña `12345678` | Error en el campo contraseña |
| 4  | Perfil → Cerrar sesión y volver a entrar | Vuelve a la lista de lotes |
| 5  | Nueva reserva → «Usar mi ubicación» | Latitud y longitud se llenan y vibra |
| 6  | Negar el permiso de ubicación | Mensaje claro, la app no se cierra |
| 7  | Admin: registrar lote con «Tomar foto» | Miniatura en la lista |
| 8  | Admin: editar lote → «Elegir de galería» | Se actualiza la foto |
| 9  | Guardar un lote o una reserva | Vibración + notificación |
| 10 | Admin: lote con un código repetido | 409 junto al campo «Código del lote» |
| 11 | Buscar y tocar un estado | La lista cambia (0,4 s después de escribir) |
| 12 | Con más de 20 lotes, bajar al final | Carga la página siguiente |
| 13 | Escanear el QR `truchaconecta://lote/<id>` | Abre el lote (admin) o su reserva (negociante) |
| 14 | Escanear un código de barras | El buscador se llena con el número |
| 15 | Sacudir el teléfono en la lista | Vibra y recarga |
| 16 | «Compartir» en una reserva con GPS | Menú del sistema con el enlace a Google Maps |
| 17 | Cerrar y abrir la app con huella registrada | Pide huella; al cancelar, «App bloqueada» |
| 18 | Segundo negociante | No ve las reservas del primero |
| 19 | Esperar 15 min y seguir usando la app | Renueva el token sola |
| 20 | Apagar el backend y tocar «Reintentar» | Mensaje de error y botón Reintentar |

## 5 · Imágenes

Las ilustraciones (fondo de agua, truchas, ovas, banner, ícono y pantalla de inicio) son originales,
dibujadas con código para este proyecto. Están en `app/assets/imagenes/` y `app/assets/images/`.
Para usar fotos propias, reemplaza el archivo **con el mismo nombre**.

## 6 · Commits

Cada commit lleva una línea `IA: <herramienta>` o `IA: ninguna`, igual que en el Registro A3 y la Declaración A5:

```powershell
git commit -m "Agrega escáner QR en la lista de lotes" -m "IA: Claude (Anthropic)"
```
