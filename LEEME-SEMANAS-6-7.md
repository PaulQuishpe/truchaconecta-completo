# TruchaConecta · Semanas 6 y 7 (guía Ruta Patrimonial adaptada)

La guía usa Django y "sitios patrimoniales". Este proyecto cumple lo mismo con **Node + Express + PostgreSQL
(Supabase)** y el dominio de TruchaConecta. El código anterior se conserva; lo nuevo está marcado con
comentarios `Semana 6` / `Semana 7`.

| En la guía (Django)                         | En TruchaConecta (Express)                                        |
|---------------------------------------------|-------------------------------------------------------------------|
| Sitio (nombre único, categoría, foto, GPS)  | **Lote** (código único, estado, foto) + **Reserva** (punto GPS)    |
| `python manage.py migrate` (+ RLS)          | `npm run migrar` (aplica `sql/02_semana6_7.sql` y activa RLS)      |
| `python manage.py test` (34)                | `npm test` en `backend/` (42 pruebas, vitest + supertest)          |
| `/api/auth/token/` y `/token/refrescar/`    | `/api/auth/login` y `/api/auth/token/refrescar`                    |
| `contenedor.py`                             | `backend/src/composicion.ts` (`construirControladores`)            |
| Interfaces `LectorSitios`…                  | `backend/src/interfaces/repositorios.ts`                           |
| `src/module/perifericos/`                   | `app/src/modules/perifericos/` (con tu estructura domain/application/infrastructure/presentation) |
| `npm test` (60)                             | `npm test` en `app/` (69 pruebas Jest)                             |

## 1 · Backend
```powershell
cd backend
npm install
# En tu .env agrega (ver .env.example): ACCESS_MINUTOS, REFRESH_DIAS, THROTTLE_LOGIN, THROTTLE_REGISTRO, MEDIA_DIR
npm run migrar      # tabla de refresh, foto del lote, latitud/longitud y RLS en todas las tablas
npm run seed        # deja lista la cuenta de administrador
npm test            # 42 pruebas en verde (no tocan Supabase)
npm run dev         # muestra la URL de Swagger y la línea EXPO_PUBLIC_API_URL para la app
```
Swagger: `http://localhost:3000/api/docs/` (en el PC) y `http://IP-DEL-PC:3000/api/docs/` (en el celular).
En Swagger: `POST /auth/login` → copia `token` → botón **Authorize**.

Si toda el aula sale por el mismo router, pon en `.env`: `THROTTLE_LOGIN=60` y `THROTTLE_REGISTRO=60`.

## 2 · App
```powershell
cd app
npm install
npx tsc --noEmit    # sin errores
npm test            # 69 pruebas en verde
npx expo start -c   # Expo Go: escanea el QR (misma Wi-Fi)
```
`.env` de la app: `EXPO_PUBLIC_API_URL=http://IP-DEL-PC:3000/api` (la consola del backend te la muestra).

## 3 · APK
```powershell
npm install -g eas-cli
eas login
eas init                           # una sola vez: agrega el projectId a app.json
# Edita eas.json → preview → EXPO_PUBLIC_API_URL con la IP de tu PC (puerto 3000)
eas build --platform android --profile preview
```
Descarga el `.apk` desde el enlace o QR que muestra EAS, permite "Instalar apps desconocidas" e instálalo.
Si cambias de red o de IP hay que volver a compilar (la IP queda dentro del APK).

## 4 · Lista de aceptación (sección 9) traducida a TruchaConecta
Usa **dos cuentas**: el administrador (`npm run seed`) para lotes y un negociante para reservas.

| #  | Prueba en TruchaConecta | Resultado esperado |
|----|-------------------------|--------------------|
| 1  | Abrir `http://IP:3000/api/docs/` en el navegador del celular | Carga Swagger |
| 2  | Registrarse (negociante) con contraseña de 8+ caracteres | Entra a la app |
| 3  | Registrarse con contraseña `12345678` | Error en el campo contraseña |
| 4  | Perfil → Cerrar sesión, y volver a entrar | Vuelve a la lista de lotes |
| 5  | Negociante: nueva reserva → **Usar mi ubicación** | Latitud/longitud se llenan y vibra |
| 6  | Negar el permiso de ubicación | Mensaje claro, la app no se cierra |
| 7  | Admin: registrar lote con **Tomar foto** | Miniatura en la lista de lotes |
| 8  | Admin: editar lote → **Elegir de galería** | Se actualiza la foto |
| 9  | Guardar un lote o una reserva | Vibración de éxito + notificación «Lote creado» / «Reserva creada» |
| 10 | Admin: crear otro lote con el mismo código | 409 junto al campo «Código del lote» |
| 11 | Escribir en el buscador y tocar un estado | La lista cambia (0,4 s después de escribir) |
| 12 | Con más de 20 lotes, bajar al final | Carga la página siguiente |
| 13 | Escanear el QR `truchaconecta://lote/<id>` (el texto está en «Editar lote») | Abre ese lote (admin) o la reserva (negociante) |
| 14 | Escanear un código de barras de un producto | El buscador se llena con ese número |
| 15 | Sacudir el teléfono en la lista de lotes | Vibra y recarga |
| 16 | Tocar **Compartir** en una reserva con GPS | Menú del sistema con el lote y el enlace a Google Maps |
| 17 | Cerrar y abrir la app (con huella registrada) | Pide huella; cancelar → «App bloqueada» |
| 18 | Con un segundo negociante | No ve las reservas del primero |
| 19 | Esperar 15 min con la app abierta y usarla | Sigue funcionando (renueva el token sola) |
| 20 | Apagar el backend y deslizar hacia abajo (o tocar **Reintentar**) | Mensaje de error y botón Reintentar |

## 5 · Qué se cambió de lo que ya existía (y por qué)
- `backend/src/config/db.ts`: el servidor se caía si Supabase cerraba una conexión inactiva (ahora solo avisa).
  También se corrigieron 2 errores de tipos que `npm run dev` ocultaba.
- La reserva de otro negociante ahora responde **404** (antes 403), como pide la guía (no revela que existe).
- Contraseña mínima de **8** (antes 6) y no solo números; por eso la prueba de registro usa `Secreta-2026`.
- `app/package.json`: `@expo/ui` pasa a `~58.1.2` porque `expo-router 58.0.34` lo exige (no se usa en el código).
- `app.json`: nombre visible «TruchaConecta», `package` de Android, permisos y plugins de los periféricos.
- `GET /api/lotes` sin `?page` sigue devolviendo un arreglo, así que nada anterior se rompe.
