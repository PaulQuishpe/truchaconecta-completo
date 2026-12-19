# TruchaConecta en la nube + APK independiente

Objetivo: que la app funcione **con cualquier internet** (Wi-Fi o datos), **sin tener la
computadora encendida**, instalada como **APK** en cualquier celular Android.

```mermaid
flowchart LR
  A[📱 APK en el celular] -- HTTPS --> B[Render · servidor Django<br/>truchaconecta-api.onrender.com]
  B -- SSL --> C[(Neon · PostgreSQL<br/>datos + fotos + comprobantes + documentos)]
  D[GitHub Actions · cada hora] -- POST /api/avisos/recordatorios/ --> B
  B -- push --> E[Servicio de Expo] --> A
```

| Pieza | Dónde | Costo | Límite importante |
|---|---|---|---|
| Servidor Django (capa back) | Render, plan Free | $0 | Se duerme tras 15 min sin uso; despierta en ~1 min |
| Base de datos (capa bd) | Neon, plan Free | $0, sin tarjeta | 1 GB por proyecto (sobra para el proyecto) |
| Recordatorio de 15 días | GitHub Actions | $0 | Corre cada hora |
| APK | EAS Build (Expo) | $0 | 15 compilaciones Android al mes |

**Por qué los archivos van dentro de la base:** el disco de Render se borra en cada reinicio.
Con `ALMACEN_ARCHIVOS=bd` las fotos, comprobantes y documentos se guardan en la tabla
`archivo_guardado` de PostgreSQL (ver `back/apps/nucleo/archivos.py`). En Docker (tu PC) se sigue
usando el disco.

---

## Paso 1 · Subir el proyecto a GitHub

Render publica el servidor desde un repositorio de GitHub.

1. Crea una cuenta en <https://github.com> y un repositorio nuevo **vacío** llamado `truchaconecta`
   (puede ser privado). No marques "Add a README".
2. Si no tienes Git: `winget install --id Git.Git -e` y abre una PowerShell nueva.
3. En la carpeta del proyecto:

```powershell
cd "$HOME\truchaconecta-completo"
git config user.name "Tu Nombre"
git config user.email "tucorreo@ejemplo.com"
git add .
git commit -m "Despliegue en la nube: Render + Neon, archivos en PostgreSQL y APK"
git remote add origin https://github.com/TU-USUARIO/truchaconecta.git
git push -u origin main
```

> El archivo `.env` (con tus contraseñas) **no se sube**: está en `.gitignore`.

## Paso 2 · Base de datos en Neon

1. Entra a <https://neon.com> → **Sign up** (puedes usar tu cuenta de GitHub).
2. **Create project**: nombre `truchaconecta`, región **AWS US East (N. Virginia)** (la misma zona
   que el servidor de Render), Postgres 17.
3. En el panel del proyecto pulsa **Connect** y copia la **cadena de conexión**. Se ve así:
   `postgresql://neondb_owner:xxxx@ep-xxxx.us-east-1.aws.neon.tech/neondb?sslmode=require`
   Guárdala: la pegas en el paso 3.

## Paso 3 · Servidor en Render

1. Entra a <https://render.com> → **Sign up** con tu cuenta de GitHub.
2. **New +** → **Blueprint** → elige el repositorio `truchaconecta` → Render lee `render.yaml`.
3. Te pide tres valores:
   - `DATABASE_URL`: la cadena de Neon del paso 2.
   - `ADMIN_EMAIL`: el correo con el que vas a entrar como administrador.
   - `ADMIN_PASSWORD`: una contraseña segura (mínimo 8, no solo números, que no se parezca al correo).
4. **Apply**. La primera vez tarda unos 5 a 10 minutos (construye la imagen Docker).
5. Cuando diga **Live**, copia la dirección del servicio (arriba, por ejemplo
   `https://truchaconecta-api.onrender.com`) y ábrela agregando `/api/salud/`:
   debe mostrar `{"app": "TruchaConecta API (Django)", "ok": true}`.

> Si Render te dio otra dirección (porque el nombre ya estaba ocupado), usa la tuya en los pasos 4 y 5.

## Paso 4 · Recordatorio "Confirma tu reserva" cada hora

1. En Render → tu servicio → **Environment** → copia el valor de `RECORDATORIOS_TOKEN`.
2. En GitHub → tu repositorio → **Settings → Secrets and variables → Actions → New repository secret**:
   - `API_URL` = `https://truchaconecta-api.onrender.com/api` (tu dirección + `/api`)
   - `RECORDATORIOS_TOKEN` = el valor que copiaste
3. Pruébalo: pestaña **Actions** → **Recordatorios de confirmación** → **Run workflow**. Debe terminar en verde.

## Paso 5 · La APK

1. Si tu dirección de Render es distinta, cámbiala en `front/eas.json` (`EXPO_PUBLIC_API_URL`, en
   `preview` y `production`).
2. Crea una cuenta gratis en <https://expo.dev>.
3. En PowerShell:

```powershell
cd "$HOME\truchaconecta-completo\front"
npm install -g eas-cli
eas login
eas init                                   # enlaza el proyecto con tu cuenta (escribe el projectId en app.json)
eas build --platform android --profile preview
```

4. La primera vez pregunta si genera la llave para firmar la app (**Generate new keystore → Yes**).
5. Espera en la cola (10 a 30 minutos en el plan gratis). Al final muestra un **enlace y un código QR**
   para descargar la APK. Ábrelo en el celular, descarga e instala (Android pedirá permitir
   "instalar apps desconocidas" para el navegador).
6. Guarda los cambios: `git add . ; git commit -m "EAS: projectId" ; git push`.

La APK se abre como **una app propia** (ícono de TruchaConecta), sin Expo Go ni navegador, y funciona
con Wi-Fi o datos móviles.

## Paso 6 (opcional) · Notificaciones push en la APK

Sin este paso todo funciona y los avisos aparecen en la pestaña **Avisos**. Para que además suene el
celular, Android necesita Firebase:

1. <https://console.firebase.google.com> → **Crear proyecto** → **Agregar app Android** con el
   paquete `ec.edu.yavirac.truchaconecta` → descarga **google-services.json** y ponlo en `front/`.
2. En `front/app.json`, dentro de `"android"`, agrega: `"googleServicesFile": "./google-services.json",`
3. Firebase → ⚙️ **Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada** (JSON).
4. `eas credentials` → Android → `preview` → **Google Service Account** → **Push Notifications (FCM V1)**
   → sube ese JSON. (Guía oficial: <https://docs.expo.dev/push-notifications/fcm-credentials/>)
5. Vuelve a compilar: `eas build --platform android --profile preview`.

---

## Cómo se comporta en el plan gratuito

- **Primera apertura del día:** si nadie usó la app en 15 minutos, el servidor se durmió. La app
  muestra *"Conectando con el servidor… puede tardar hasta 1 minuto"* y espera sola.
- **Cada `git push` a `main`** vuelve a publicar el servidor automáticamente.
- **Datos:** quedan en Neon; no se pierden aunque Render reinicie.
- **Para la exposición:** abre la app 2 minutos antes para que el servidor ya esté despierto.

## Si algo falla

| Síntoma | Qué revisar |
|---|---|
| Render: *Deploy failed* en `migrate` | `DATABASE_URL` mal copiada (debe terminar en `?sslmode=require`) |
| Render: *ADMIN_PASSWORD no es segura* | Cambia la contraseña en **Environment** y pulsa **Manual Deploy** |
| La APK dice *No hay conexión con el servidor* | Abre `TU-URL/api/salud/` en el navegador del celular; revisa `EXPO_PUBLIC_API_URL` en `eas.json` y vuelve a compilar |
| GitHub Actions en rojo con 403 | `RECORDATORIOS_TOKEN` distinto al de Render |
