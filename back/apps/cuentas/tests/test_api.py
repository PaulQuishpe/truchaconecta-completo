"""Pruebas de la API de cuentas (peticiones HTTP reales a Django con SQLite en memoria)."""
from unittest import mock

from rest_framework.throttling import ScopedRateThrottle

from apps.nucleo.pruebas import CLAVE, PruebaApi


class PruebasApiCuentas(PruebaApi):
    def test_registro_devuelve_201_con_tokens_y_perfil_sin_contrasena(self):
        r = self.client.post(
            "/api/auth/registro/",
            {"nombre": "Pedro Ruiz", "email": "pedro@c.ec", "password": CLAVE, "telefono": "0991234567", "negocio": "Criadero"},
            format="json",
        )
        self.assertEqual(r.status_code, 201)
        self.assertEqual(sorted(r.data), ["access", "perfil", "refresh"])
        self.assertEqual(r.data["perfil"]["rol"], "negociante")
        self.assertNotIn(CLAVE, str(r.data))

    def test_registro_con_12345678_responde_400_en_el_campo_password(self):
        r = self.client.post(
            "/api/auth/registro/",
            {"nombre": "Pedro", "email": "p@c.ec", "password": "12345678", "telefono": "0991234567", "negocio": "Criadero"},
            format="json",
        )
        self.assertEqual(r.status_code, 400)
        self.assertIn("password", r.data)

    def test_login_correcto_y_clave_incorrecta(self):
        self.assertEqual(self.client.post("/api/auth/token/", {"email": "ANA@trucha.ec", "password": CLAVE}, format="json").status_code, 200)
        r = self.client.post("/api/auth/token/", {"email": "ana@trucha.ec", "password": "otra-clave-99"}, format="json")
        self.assertEqual((r.status_code, r.data["detail"]), (401, "Correo o contraseña incorrectos."))

    def test_perfil_sin_token_401_y_con_token_200(self):
        self.assertEqual(self.client.get("/api/auth/perfil/").status_code, 401)
        self.entrar(self.admin)
        self.assertEqual(self.client.get("/api/auth/perfil/").data["rol"], "admin")

    def test_refresh_rota_y_el_viejo_deja_de_servir(self):
        refresh = self.entrar(self.ana)["refresh"]
        self.salir()
        r1 = self.client.post("/api/auth/token/refrescar/", {"refresh": refresh}, format="json")
        self.assertEqual(r1.status_code, 200)
        self.assertNotEqual(r1.data["refresh"], refresh)
        self.assertEqual(self.client.post("/api/auth/token/refrescar/", {"refresh": refresh}, format="json").status_code, 401)

    def test_logout_invalida_el_refresh(self):
        refresh = self.entrar(self.ana)["refresh"]
        self.salir()
        self.assertEqual(self.client.post("/api/auth/logout/", {"refresh": refresh}, format="json").status_code, 204)
        self.assertEqual(self.client.post("/api/auth/token/refrescar/", {"refresh": refresh}, format="json").status_code, 401)

    def test_sexto_login_en_un_minuto_responde_429(self):
        with mock.patch.object(ScopedRateThrottle, "THROTTLE_RATES", {"login": "5/min", "registro": "10/min"}):
            for _ in range(5):
                self.client.post("/api/auth/token/", {"email": "x@x.ec", "password": "mal"}, format="json")
            r = self.client.post("/api/auth/token/", {"email": "x@x.ec", "password": "mal"}, format="json")
        self.assertEqual(r.status_code, 429)

    def test_swagger_abre_sin_internet(self):
        self.assertEqual(self.client.get("/api/docs/").status_code, 200)
        self.assertEqual(self.client.get("/api/schema/").status_code, 200)
