"""Configuración central del backend de TruchaConecta (Django + DRF + Supabase).

CONCEPTO: "settings.py" es el único archivo donde Django aprende cómo funciona el proyecto:
qué aplicaciones están activas, a qué base de datos se conecta, cómo se autentica la gente
y cómo se comporta la API REST.

REGLA DE ORO: los secretos (clave de Django, contraseña de la base) NO se escriben aquí.
Se leen del archivo .env, que nunca se sube a git.
"""
import os
import socket
import sys
from datetime import timedelta
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

# Carpeta raíz del backend; sirve para construir rutas sin depender del computador de cada persona.
BASE_DIR = Path(__file__).resolve().parent.parent

# Carga las variables del archivo .env para que os.getenv pueda leerlas.
load_dotenv(BASE_DIR / ".env")


def leer_lista(nombre):
    """Convierte una variable como "a,b,c" en la lista ["a", "b", "c"]."""
    return [valor.strip() for valor in os.getenv(nombre, "").split(",") if valor.strip()]


def ip_red_local():
    """Averigua la dirección IP de esta computadora en la red Wi-Fi (la que usa el celular)."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as conexion:
        try:
            # No envía datos: solo pregunta al sistema qué dirección usaría para salir a la red.
            conexion.connect(("192.0.2.1", 80))
            return conexion.getsockname()[0]
        except OSError:
            return "127.0.0.1"  # Sin red solo se puede usar la propia computadora.


# True cuando se ejecuta "python manage.py test".
EJECUTANDO_PRUEBAS = len(sys.argv) > 1 and sys.argv[1] == "test"

# ---------------------------------------------------------------------------
# Seguridad básica
# ---------------------------------------------------------------------------
# Clave que Django usa para firmar información (también firma los tokens JWT).
# SIN valor por defecto a propósito: si falta, el proyecto no arranca y no queda una clave débil.
# (Las pruebas automáticas usan una clave propia: nunca tocan datos reales.)
if EJECUTANDO_PRUEBAS:
    SECRET_KEY = "clave-solo-para-pruebas-automaticas-de-truchaconecta"
else:
    SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "")
    if not SECRET_KEY or SECRET_KEY == "cambia-esta-clave":
        raise ImproperlyConfigured(
            "Falta DJANGO_SECRET_KEY en el archivo .env. Genera una con: "
            'python -c "import secrets; print(secrets.token_urlsafe(50))"'
        )

# En True muestra el detalle de los errores (solo para desarrollo, nunca en producción).
DEBUG = os.getenv("DJANGO_DEBUG", "False") == "True"

# HTTPS: detrás del túnel (Cloudflare) o de la plataforma de despliegue, el proxy avisa con
# X-Forwarded-Proto que la petición original llegó cifrada.
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
# Orígenes HTTPS de confianza para el panel /admin/ publicado (ej. https://xxxx.trycloudflare.com).
CSRF_TRUSTED_ORIGINS = leer_lista("CSRF_TRUSTED_ORIGINS")
if os.getenv("FORZAR_HTTPS", "False") == "True":
    # Solo cuando la API ya se publica por HTTPS: redirige http -> https y marca las cookies seguras.
    SECURE_SSL_REDIRECT = True
    # La revisión de salud de la plataforma (Render) entra por HTTP interno: no se redirige.
    SECURE_REDIRECT_EXEMPT = [r"^api/salud/$"]
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = 3600

# Direcciones desde las que se acepta llamar al servidor.
ALLOWED_HOSTS = leer_lista("DJANGO_ALLOWED_HOSTS") or ["localhost", "127.0.0.1"]
# En RENDER (nube) la plataforma pone sola su dirección pública, por ejemplo truchaconecta.onrender.com.
RENDER_HOST = os.getenv("RENDER_EXTERNAL_HOSTNAME", "").strip()
if RENDER_HOST:
    ALLOWED_HOSTS.append(RENDER_HOST)
    CSRF_TRUSTED_ORIGINS.append(f"https://{RENDER_HOST}")
# En desarrollo se aceptan además la IP local (celular físico) y 10.0.2.2 (emulador de Android).
if DEBUG or EJECUTANDO_PRUEBAS:
    ALLOWED_HOSTS += [ip_red_local(), "10.0.2.2", "testserver"]

# ---------------------------------------------------------------------------
# Aplicaciones, filtros y rutas
# ---------------------------------------------------------------------------
INSTALLED_APPS = [
    # --- Incluidas con Django ---
    "django.contrib.admin",  # Panel /admin/ para ver y editar datos.
    "django.contrib.auth",  # Usuarios, contraseñas cifradas y permisos.
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # --- Paquetes de terceros ---
    "rest_framework",  # Django REST Framework: permite crear la API REST.
    "rest_framework_simplejwt",  # Tokens JWT (login sin guardar sesiones en el servidor).
    # Lista de refresh ya usados: hace REAL la rotación (el refresh viejo deja de servir).
    "rest_framework_simplejwt.token_blacklist",
    "drf_spectacular",  # Documentación OpenAPI automática.
    "drf_spectacular_sidecar",  # Swagger UI incluido localmente (sin internet).
    "corsheaders",  # Permite que Expo web (otro puerto) consuma la API.
    # --- Nuestras aplicaciones (una por función del sistema) ---
    "apps.nucleo",  # Piezas compartidas: errores, traducción de fallos, imágenes, RLS.
    "apps.cuentas",  # Registro, login y perfil (negociante o administrador).
    "apps.importaciones",  # Importaciones de ovas (historial del administrador + documentos).
    "apps.lotes",  # Ventas de alevines (CRUD del administrador + foto).
    "apps.reservas",  # Reservas de cada negociante + comprobante de pago.
    "apps.avisos",  # Avisos a los criaderos (bandeja en la app + notificaciones push).
]

# Filtros por los que pasa cada petición HTTP antes de llegar al controlador (el orden importa).
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",  # Sirve /static/ sin Nginx (Docker, gunicorn).
    "corsheaders.middleware.CorsMiddleware",  # Debe ir antes de CommonMiddleware.
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ]
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# ---------------------------------------------------------------------------
# Base de datos
# ---------------------------------------------------------------------------
if EJECUTANDO_PRUEBAS:
    # Las pruebas usan una base temporal en memoria: así nunca tocan los datos reales de Supabase.
    DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}}
    # Cifrar contraseñas es lento a propósito; en las pruebas se usa un método rápido.
    PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
else:
    URL_BASE_DATOS = os.getenv("DATABASE_URL", "")
    # Si todavía está el texto de ejemplo, se avisa con un mensaje claro en lugar de fallar sin explicación.
    if not URL_BASE_DATOS or "PROJECT_REF" in URL_BASE_DATOS or "[YOUR" in URL_BASE_DATOS:
        raise ImproperlyConfigured("Falta la conexión a Supabase. Ejecuta: python scripts/configurar_supabase.py")
    # Aquí se guardan y leen los registros. Con Supabase la conexión viaja cifrada (SSL).
    DATABASES = {
        "default": dj_database_url.parse(
            URL_BASE_DATOS,
            ssl_require=os.getenv("DB_SSL", "true").lower() == "true",
            conn_health_checks=True,
        )
    }
    # Compatible con el "pooler" de Neon/Supabase (PgBouncer): sin cursores del lado del servidor.
    DATABASES["default"]["DISABLE_SERVER_SIDE_CURSORS"] = True
    # CONTRASEÑAS CON BCRYPT (guía final, sección 4): el primero de la lista cifra las claves nuevas.
    # Los demás solo sirven para LEER claves antiguas; al iniciar sesión, Django las recifra con bcrypt.
    # En la base se ve así: auth_user.password = "bcrypt_sha256$$2b$12$..."
    PASSWORD_HASHERS = [
        "django.contrib.auth.hashers.BCryptSHA256PasswordHasher",
        "django.contrib.auth.hashers.PBKDF2PasswordHasher",
        "django.contrib.auth.hashers.PBKDF2SHA1PasswordHasher",
        "django.contrib.auth.hashers.Argon2PasswordHasher",
        "django.contrib.auth.hashers.ScryptPasswordHasher",
    ]

# Tipo de clave primaria por defecto (Lote y Reserva definen la suya como UUID).
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Reglas que debe cumplir una contraseña nueva (las usa el servicio de cuentas al registrar).
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# ---------------------------------------------------------------------------
# Idioma, archivos estáticos y fotos
# ---------------------------------------------------------------------------
LANGUAGE_CODE = "es-ec"
TIME_ZONE = "America/Guayaquil"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
# "collectstatic" copia aquí los archivos de /admin/ y Swagger (los sirve WhiteNoise en Docker).
STATIC_ROOT = BASE_DIR / "staticfiles"

# Fotos de los lotes: se guardan en "media/" y se publican bajo /media/.
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
# En Docker (sin DEBUG) Django publica /media/ solo si SERVIR_MEDIA=True.
SERVIR_MEDIA = os.getenv("SERVIR_MEDIA", "False") == "True"
# Los comprobantes de pago son PRIVADOS: van a otra carpeta que NO se publica.
# Solo se ven con un enlace firmado que vence en 1 hora.
COMPROBANTES_ROOT = BASE_DIR / "comprobantes"
# Documentos de las importaciones (PDF o foto): también PRIVADOS, solo el administrador.
DOCUMENTOS_ROOT = BASE_DIR / "documentos"
DOCUMENTO_MAX_BYTES = 5 * 1024 * 1024
# Dónde se guardan fotos, comprobantes y documentos (ver apps/nucleo/archivos.py):
#   "disco" -> las carpetas de arriba (Docker en tu PC, por defecto)
#   "bd"    -> dentro de PostgreSQL (nube: Render borra su disco en cada reinicio)
ALMACEN_ARCHIVOS = os.getenv("ALMACEN_ARCHIVOS", "disco").strip().lower()
# Tamaño máximo de una foto (2 MB). El servidor NO confía en que la app ya la comprimió.
FOTO_MAX_BYTES = 2 * 1024 * 1024
# Tamaño máximo de un comprobante (5 MB).
COMPROBANTE_MAX_BYTES = 5 * 1024 * 1024
# El JSON con una imagen en base64 pesa ~1,37 veces la imagen: se sube el límite de Django.
DATA_UPLOAD_MAX_MEMORY_SIZE = 10 * 1024 * 1024

CORS_ALLOWED_ORIGINS = leer_lista("CORS_ALLOWED_ORIGINS")

# ---------------------------------------------------------------------------
# API REST
# ---------------------------------------------------------------------------
REST_FRAMEWORK = {
    # QUIÉN ERES: se lee el token JWT de la cabecera "Authorization: Bearer <token>".
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework_simplejwt.authentication.JWTAuthentication"],
    # QUÉ PUEDES HACER: por defecto TODA la API exige un usuario autenticado.
    # Solo registro, login, refrescar y el enlace firmado del comprobante se abren a propósito.
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    # Las listas paginadas se entregan de 20 en 20: { count, next, previous, results }.
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
    # LÍMITE DE INTENTOS: frena a quien prueba contraseñas. Al pasarse, la API responde 429.
    "DEFAULT_THROTTLE_RATES": {
        "login": os.getenv("THROTTLE_LOGIN", "10/min"),
        "registro": os.getenv("THROTTLE_REGISTRO", "10/min"),
    },
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    # Convierte los errores del negocio en respuestas HTTP (400, 403, 404, 409, 503).
    "EXCEPTION_HANDLER": "apps.nucleo.manejador_errores.manejar_errores",
}

# Duración de los tokens: el "access" vive poco (si lo roban sirve poco tiempo);
# el "refresh" vive más y solo sirve para pedir un "access" nuevo.
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    # Cada renovación entrega también un "refresh" nuevo...
    "ROTATE_REFRESH_TOKENS": True,
    # ...y el anterior pasa a la lista negra: ya no se puede volver a usar.
    "BLACKLIST_AFTER_ROTATION": True,
    "UPDATE_LAST_LOGIN": True,
}

SPECTACULAR_SETTINGS = {
    "TITLE": "API TruchaConecta",
    "DESCRIPTION": (
        "Backend de la app móvil TruchaConecta: cuentas con JWT (acceso 15 min + refresh 7 días con "
        "rotación), importaciones de ovas, ventas de alevines, reservas con prioridad, confirmación 15 días "
        "antes, pagos, avisos push e historiales.\n\n"
        "**Cómo probar:** 1) `POST /api/auth/token/` 2) copia `access` 3) botón **Authorize**."
    ),
    "VERSION": "3.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "SWAGGER_UI_DIST": "SIDECAR",
    "SWAGGER_UI_FAVICON_HREF": "SIDECAR",
    "REDOC_DIST": "SIDECAR",
    # Separa el esquema de entrada y de salida (necesario para documentar la subida de fotos).
    "COMPONENT_SPLIT_REQUEST": True,
    # Nombres claros para los dos campos "estado" (lote y reserva) en la documentación.
    "ENUM_NAME_OVERRIDES": {
        "EstadoLoteEnum": "apps.lotes.models.lote.Lote.Estado",
        "EstadoReservaEnum": "apps.reservas.models.reserva.Reserva.Estado",
    },
}

# Notificaciones push con el servicio GRATUITO de Expo. False = solo bandeja de avisos (pruebas).
ENVIAR_PUSH = os.getenv("ENVIAR_PUSH", "True") == "True" and not EJECUTANDO_PRUEBAS

# Registro en consola de cada petición (método, ruta y código) para depurar en clase.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"consola": {"class": "logging.StreamHandler"}},
    "loggers": {"django.request": {"handlers": ["consola"], "level": "WARNING"}},
}

# WhiteNoise avisa si aún no existe staticfiles/ (se crea con collectstatic en Docker): no es un error.
import warnings  # noqa: E402

warnings.filterwarnings("ignore", message="No directory at", category=UserWarning)
