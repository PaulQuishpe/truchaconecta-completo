# TruchaConecta · Proyecto completo (app + servidor propio + base de datos)

```
app/      → archivos de la app Expo para copiar sobre tu proyecto (src, package.json, tsconfig.json, .env.example)
backend/  → servidor propio (Node + Express + PostgreSQL), con su SQL
```
Cadena completa: **App móvil → HTTP/JSON → Controller → Service → Repository → PostgreSQL**.

## Qué se corrigió respecto al zip anterior
1. **No había forma segura de ser administrador.** Ahora `npm run seed` crea el administrador o convierte en
   administrador a una cuenta que ya exista (por ejemplo, la que registraste desde la app).
2. **La pantalla de Lotes escondía el botón "Registrar lote"** cuando fallaba la carga. Ahora el error se
   muestra dentro de la lista y el botón sigue disponible.
3. **Los errores del formulario podían quedar fuera de pantalla** y parecía que "Guardar" no hacía nada. Ahora
   aparece un resumen rojo junto al botón (por ejemplo: "Revisa el formulario (2 problemas): …").
4. **Las fechas se escriben solo con números**: escribes `20261201` y el campo muestra `2026-12-01`.
5. **El servidor muestra cada petición en su consola** (`POST /api/lotes -> 201`), para saber si la app llegó y por qué falló.
6. Se quitó todo lo de Supabase de la app: menos paquetes y menos puntos de falla.

## Paso 1 · Base de datos
Elige UNA opción:
- **Supabase:** SQL Editor → pega `backend/sql/esquema_backend.sql` → Run. Luego **Connect → Session pooler → URI**
  y copia la cadena (la conexión directa necesita IPv6).
- **PostgreSQL local:** `createdb truchaconecta` y `psql -d truchaconecta -f backend/sql/esquema_backend.sql`.

Crea el esquema `trucha`, así que no choca con otras tablas del proyecto.

## Paso 2 · Servidor
Deja la carpeta `backend` junto a tu proyecto Expo (no dentro de él).
```powershell
cd backend
copy .env.example .env
npm install
```
Edita `.env`: `DATABASE_URL`, `DB_SSL` (true para Supabase, false para local), `JWT_SECRET`, y `ADMIN_EMAIL` /
`ADMIN_PASSWORD`. Si la clave de la base tiene símbolos, codifícalos (`@` = `%40`). Luego:
```powershell
npm run seed     # deja la cuenta de administrador lista
npm run dev      # deja esta terminal abierta
```
Comprueba: `http://localhost:3000/api/salud` en el PC, y `http://IP-DEL-PC:3000/api/salud` en el navegador del celular.

## Paso 3 · App
1. Haz una copia de tu `src` actual si quieres conservarla (o confía en el tag `entrega-1` de Git).
2. En tu proyecto Expo: `Remove-Item src -Recurse -Force`, y copia dentro la carpeta `app/src` de este zip.
3. Reemplaza `package.json` y `tsconfig.json` por los de `app/` y ejecuta `npm install`.
   **No toques tu `app.json` ni tu carpeta `assets`.**
4. Crea el `.env` de la app (junto a `package.json`):
   ```
   EXPO_PUBLIC_API_URL=http://IP-DEL-PC:3000/api
   ```
   La IP sale de `ipconfig` (IPv4 de tu Wi-Fi). Agrégalo al `.gitignore`.
5. `npx expo start -c` y escanea el QR (celular y PC en la misma Wi-Fi).

## Cómo registrar un lote (con el administrador)
1. Entra con el correo y la clave de `ADMIN_EMAIL` / `ADMIN_PASSWORD`. En la pestaña **Perfil** debe decir
   "Administrador / Importador".
2. Pestaña **Lotes** → **Registrar lote**.
3. Llena todo; las fechas escríbelas solo con números (`20261201`). La llegada no puede ser antes de la importación.
4. **Guardar lote**. En la consola del servidor debe aparecer `POST /api/lotes -> 201`.

## Si algo falla
| Qué ves | Qué hacer |
|---|---|
| No aparece el botón "Registrar lote" | La cuenta no es admin. Pon ese correo en `ADMIN_EMAIL`, ejecuta `npm run seed`, cierra sesión y entra de nuevo |
| "No se pudo conectar con el servidor" | Servidor encendido, IP correcta en el `.env` de la app, misma Wi-Fi, firewall (permitir redes privadas) |
| Aparece el resumen rojo al guardar | Corrige los campos marcados en rojo (revisa las fechas y que la cantidad y el precio sean números) |
| En la consola del servidor: `POST /api/lotes -> 403` | La cuenta no es administrador |
| `-> 401` | Sesión vencida: cierra sesión y vuelve a entrar |
| `-> 409` "Ya existe un registro…" | Ya hay un lote con ese código |
| `-> 400` con un mensaje | Ese mensaje dice qué dato no es válido |
| `-> 500` y un error en la consola | Copia ese error completo y envíalo |
| `relation "trucha.lotes" does not exist` | Falta ejecutar `backend/sql/esquema_backend.sql` en esa misma base |
| `password authentication failed` / `ENOTFOUND` | Revisa `DATABASE_URL`; en Supabase usa el *Session pooler* |
