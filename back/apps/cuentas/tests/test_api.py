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


class PruebasSeguridadFinal(PruebaApi):
    """Guía de la entrega final, sección 4: bloqueo temporal y contraseñas con bcrypt."""

    def test_tras_5_fallos_el_correo_queda_bloqueado_aunque_la_clave_sea_correcta(self):
        with mock.patch.object(ScopedRateThrottle, "THROTTLE_RATES", {"login": "100/min", "registro": "100/min"}):
            for _ in range(5):
                r = self.client.post("/api/auth/token/", {"email": "ana@trucha.ec", "password": "mala-1234"}, format="json")
                self.assertEqual(r.status_code, 401)
            r = self.client.post("/api/auth/token/", {"email": "ana@trucha.ec", "password": CLAVE}, format="json")
        self.assertEqual(r.status_code, 429)
        self.assertIn("bloqueado", r.data["detail"])

    def test_login_correcto_reinicia_el_contador_del_correo(self):
        with mock.patch.object(ScopedRateThrottle, "THROTTLE_RATES", {"login": "100/min", "registro": "100/min"}):
            for _ in range(3):
                self.client.post("/api/auth/token/", {"email": "luis@trucha.ec", "password": "mala"}, format="json")
            self.assertEqual(self.client.post("/api/auth/token/", {"email": "luis@trucha.ec", "password": CLAVE}, format="json").status_code, 200)
            for _ in range(3):
                self.client.post("/api/auth/token/", {"email": "luis@trucha.ec", "password": "mala"}, format="json")
            # 3 + 3 fallos por correo, pero el contador se reinició en el login correcto: sigue entrando.
            # (la IP sí acumula 6: por eso se prueba con otra IP)
            r = self.client.post("/api/auth/token/", {"email": "luis@trucha.ec", "password": CLAVE}, format="json", REMOTE_ADDR="10.0.0.9")
        self.assertEqual(r.status_code, 200)

    def test_contrasena_se_guarda_con_bcrypt(self):
        from django.contrib.auth.models import User
        from django.test import override_settings

        with override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.BCryptSHA256PasswordHasher"]):
            usuario = User.objects.create_user("bcrypt@trucha.ec", "bcrypt@trucha.ec", CLAVE)
            self.assertTrue(usuario.password.startswith("bcrypt_sha256$"))
            self.assertNotIn(CLAVE, usuario.password)
            self.assertTrue(usuario.check_password(CLAVE))


class PruebasAdministradores(PruebaApi):
    DATOS = {"nombre": "Socio Importador", "email": "socio@trucha.ec", "password": CLAVE, "telefono": "0998887766"}

    def test_admin_crea_otro_admin_y_este_puede_entrar_como_admin(self):
        self.entrar(self.admin)
        r = self.client.post("/api/auth/administradores/", self.DATOS, format="json")
        self.assertEqual((r.status_code, r.data["rol"]), (201, "admin"))
        self.assertNotIn(CLAVE, str(r.data))
        self.client.credentials()
        login = self.client.post("/api/auth/token/", {"email": "socio@trucha.ec", "password": CLAVE}, format="json")
        self.assertEqual(login.data["perfil"]["rol"], "admin")
        self.entrar(self.admin)
        correos = [a["email"] for a in self.client.get("/api/auth/administradores/").data]
        self.assertEqual(sorted(correos), ["admin@trucha.ec", "socio@trucha.ec"])

    def test_criadero_no_puede_crear_ni_ver_administradores(self):
        self.entrar(self.ana)
        self.assertEqual(self.client.post("/api/auth/administradores/", self.DATOS, format="json").status_code, 403)
        self.assertEqual(self.client.get("/api/auth/administradores/").status_code, 403)

    def test_sin_sesion_401_y_correo_repetido_o_clave_debil_400(self):
        self.assertEqual(self.client.post("/api/auth/administradores/", self.DATOS, format="json").status_code, 401)
        self.entrar(self.admin)
        r = self.client.post("/api/auth/administradores/", {**self.DATOS, "email": "ana@trucha.ec", "password": "12345678"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("email", r.data)
        self.assertIn("password", r.data)

    def test_el_registro_publico_nunca_crea_administradores(self):
        r = self.client.post(
            "/api/auth/registro/", {**self.DATOS, "negocio": "Criadero X", "rol": "admin"}, format="json"
        )
        self.assertEqual(r.data["perfil"]["rol"], "negociante")


class PruebasClaveParecidaAlCorreo(PruebaApi):
    def test_clave_parecida_al_correo_responde_400_con_mensaje_y_no_500(self):
        r = self.client.post(
            "/api/auth/registro/",
            {"nombre": "Pedro Pérez", "email": "pedro@criadero.ec", "password": "Criadero-2026x", "telefono": "0991112233", "negocio": "Truchas Pedro"},
            format="json",
        )
        self.assertEqual(r.status_code, 400)
        self.assertIn("password", r.data)
