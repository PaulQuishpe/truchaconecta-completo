"""Envío de notificaciones push con el servicio GRATUITO de Expo.

TEORÍA — La app obtiene un token "ExponentPushToken[...]" y lo registra en /api/avisos/dispositivos/.
El servidor manda un POST a https://exp.host/--/api/v2/push/send y Expo lo entrega al celular
(por Firebase en Android). No necesita claves para empezar: costo cero.
"""
import json
import logging
import urllib.request

from apps.avisos.interfaces import EnviadorPush

registro = logging.getLogger(__name__)
URL_EXPO = "https://exp.host/--/api/v2/push/send"


class EnviadorPushExpo(EnviadorPush):
    def __init__(self, url=URL_EXPO, espera=5):
        self._url = url
        self._espera = espera

    def enviar(self, tokens, titulo, cuerpo, datos=None):
        tokens = [t for t in tokens if t.startswith("ExponentPushToken[") or t.startswith("ExpoPushToken[")]
        # Expo acepta hasta 100 mensajes por petición.
        for i in range(0, len(tokens), 100):
            mensajes = [
                {"to": t, "title": titulo, "body": cuerpo, "sound": "default", "data": datos or {}} for t in tokens[i : i + 100]
            ]
            peticion = urllib.request.Request(
                self._url,
                data=json.dumps(mensajes).encode(),
                headers={"Content-Type": "application/json", "Accept": "application/json"},
                method="POST",
            )
            try:
                with urllib.request.urlopen(peticion, timeout=self._espera) as respuesta:
                    respuesta.read()
            except OSError as error:
                # Sin internet o Expo caído: el aviso ya está en la bandeja de la app, no se rompe nada.
                registro.warning("No se pudo enviar el push: %s", error)


class EnviadorPushNulo(EnviadorPush):
    """Para pruebas o con ENVIAR_PUSH=False: no envía nada."""

    def __init__(self):
        self.enviados = []

    def enviar(self, tokens, titulo, cuerpo, datos=None):
        self.enviados.append((list(tokens), titulo, cuerpo, datos))
