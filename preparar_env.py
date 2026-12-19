"""Crea el archivo .env de la raíz a partir de .env.example con claves ALEATORIAS.

Uso:  python preparar_env.py        (solo usa la biblioteca estándar de Python)

- Genera DJANGO_SECRET_KEY, POSTGRES_PASSWORD, ADMIN_PASSWORD y DEMO_PASSWORD.
- Agrega a DJANGO_ALLOWED_HOSTS la IP de este PC en la Wi-Fi (la que usa el celular).
- Si .env ya existe, no lo toca.
"""
import secrets
import socket
import string
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
DESTINO = RAIZ / ".env"


def clave(n=20):
    # Letras, números y un símbolo seguro para URLs: pasa los validadores de Django.
    alfabeto = string.ascii_letters + string.digits
    return "Tc-" + "".join(secrets.choice(alfabeto) for _ in range(n))


def ip_local():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 80))
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


def main():
    if DESTINO.exists():
        print(".env ya existe: no se modificó.")
        return
    reemplazos = {
        "DJANGO_SECRET_KEY": secrets.token_urlsafe(50),
        "POSTGRES_PASSWORD": clave(),
        "ADMIN_PASSWORD": clave(),
        "DEMO_PASSWORD": clave(),
    }
    ip = ip_local()
    lineas = []
    for linea in (RAIZ / ".env.example").read_text(encoding="utf-8").splitlines():
        nombre = linea.split("=", 1)[0]
        if nombre in reemplazos:
            linea = f"{nombre}={reemplazos[nombre]}"
        elif nombre == "DJANGO_ALLOWED_HOSTS":
            linea = linea.replace("192.168.1.10", ip)
        lineas.append(linea)
    DESTINO.write_text("\n".join(lineas) + "\n", encoding="utf-8")
    print(f".env creado. IP de este PC: {ip}")
    print(f"  Administrador: admin@truchaconecta.ec / {reemplazos['ADMIN_PASSWORD']}")
    print(f"  Criaderos de prueba: ana@, luis@ y maria@criadero.ec / {reemplazos['DEMO_PASSWORD']}")
    print("Anota estas claves para la defensa (también están en .env).")


if __name__ == "__main__":
    main()
