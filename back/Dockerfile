# Imagen del backend Django (capa "back"). La levanta docker-compose.yml de la raíz.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# Primero solo las dependencias: Docker reutiliza esta capa mientras requirements.txt no cambie.
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .
RUN chmod +x docker-entrypoint.sh \
    && useradd --create-home --uid 1000 app \
    && mkdir -p media comprobantes documentos staticfiles \
    && chown -R app:app /app
# El servidor no corre como root.
USER app

EXPOSE 8000
ENTRYPOINT ["./docker-entrypoint.sh"]
