"""python scripts/configurar_supabase.py

Asistente para dejar listo el archivo .env del backend:
  1. Pide la cadena del "Session pooler" de Supabase (Project Settings -> Database -> Connection string).
  2. Codifica los símbolos de la contraseña (@ # / ...) para que la URL sea válida.
  3. Genera una DJANGO_SECRET_KEY nueva si falta.
  4. Prueba la conexión y explica el error si no conecta.
No muestra ni imprime la contraseña.
"""
import getpass
import secrets
import sys
from pathlib import Path
from urllib.parse import quote, urlsplit, urlunsplit

RAIZ = Path(__file__).resolve().parent.parent
ENV = RAIZ / ".env"
EJEMPLO = RAIZ / ".env.example"


def leer_env():
    if not ENV.exists():
        ENV.write_text(EJEMPLO.read_text(encoding="utf-8"), encoding="utf-8")
        print("Se creó .env a partir de .env.example")
    return ENV.read_text(encoding="utf-8").splitlines()


def poner(lineas, clave, valor):
    for i, linea in enumerate(lineas):
        if linea.startswith(f"{clave}="):
            lineas[i] = f"{clave}={valor}"
            return
    lineas.append(f"{clave}={valor}")


def main():
    lineas = leer_env()
    print("Pega la cadena del Session pooler (con [YOUR-PASSWORD] tal cual):")
    cadena = input("> ").strip()
    partes = urlsplit(cadena)
    if partes.scheme not in ("postgresql", "postgres") or not partes.hostname:
        sys.exit("Esa no parece una cadena de PostgreSQL (debe empezar con postgresql://).")
    clave = getpass.getpass("Contraseña de la base (no se muestra): ")
    usuario = partes.username or "postgres"
    red = f"{usuario}:{quote(clave, safe='')}@{partes.hostname}:{partes.port or 5432}"
    url = urlunsplit(("postgresql", red, partes.path or "/postgres", "", ""))
    poner(lineas, "DATABASE_URL", url)
    poner(lineas, "DB_SSL", "true")

    if not any(l.startswith("DJANGO_SECRET_KEY=") and "cambia-esta-clave" not in l for l in lineas):
        poner(lineas, "DJANGO_SECRET_KEY", secrets.token_urlsafe(50))
        print("Se generó una DJANGO_SECRET_KEY nueva.")
    ENV.write_text("\n".join(lineas) + "\n", encoding="utf-8")

    try:
        import psycopg

        with psycopg.connect(url, sslmode="require", connect_timeout=10) as conexion:
            conexion.execute("select 1")
        print("Conexión correcta. Ahora: python manage.py migrate")
    except Exception as error:  # noqa: BLE001 - se explica cualquier fallo al estudiante
        print("No se pudo conectar:", type(error).__name__)
        print("Revisa: la contraseña, que uses el Session pooler (puerto 5432) y tu conexión a internet.")


if __name__ == "__main__":
    main()
