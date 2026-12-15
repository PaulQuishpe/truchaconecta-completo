/**
 * Semana 6 · Documentación OpenAPI de la API (se ve en /api/docs con Swagger UI).
 *
 * En Django la genera drf-spectacular leyendo el código; en Express se escribe aquí.
 * REGLA: si agregas o cambias una ruta en routes/index.ts, actualiza también este archivo.
 */
const json = (schema: object) => ({ "application/json": { schema } });
const ref = (nombre: string) => ({ $ref: `#/components/schemas/${nombre}` });
const error = (descripcion: string) => ({ description: descripcion, content: json(ref("Error")) });
const idParam = { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } };
const privado = [{ bearerAuth: [] }];

const erroresComunes = {
  401: error("Sin token o token vencido"),
  503: error("La base de datos no responde"),
};

export const especificacionOpenApi = {
  openapi: "3.0.3",
  info: {
    title: "API TruchaConecta",
    version: "1.1.0",
    description:
      "Backend de la app móvil TruchaConecta (Node + Express + PostgreSQL/Supabase). " +
      "Cuentas con JWT (acceso 15 min + refresh 7 días con rotación), lotes de ovas con búsqueda, " +
      "paginación y foto, y reservas por negociante.\n\n" +
      "**Cómo probar:** 1) `POST /auth/login` 2) copia el `token` 3) botón **Authorize** → pégalo.",
  },
  servers: [{ url: "/api" }],
  tags: [
    { name: "Cuentas", description: "Registro, login y renovación del token" },
    { name: "Lotes", description: "Lotes de ovas importados (escritura solo administrador)" },
    { name: "Reservas", description: "Reservas de cada negociante (cada uno ve solo las suyas)" },
    { name: "Comprobantes", description: "Imagen del comprobante de pago" },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: { type: "string", example: "Ya existe un lote con ese código." },
          campos: { type: "object", additionalProperties: { type: "string" }, example: { codigo: "Ya existe un lote con ese código." } },
        },
      },
      Perfil: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          nombre: { type: "string" },
          email: { type: "string" },
          telefono: { type: "string" },
          negocio: { type: "string" },
          rol: { type: "string", enum: ["admin", "negociante"] },
        },
      },
      Tokens: {
        type: "object",
        properties: {
          token: { type: "string", description: "Acceso (15 min). Va en Authorization: Bearer" },
          refresh: { type: "string", description: "Refresh (7 días). Solo para /auth/token/refrescar" },
        },
      },
      Sesion: { allOf: [ref("Tokens"), { type: "object", properties: { perfil: ref("Perfil") } }] },
      Registro: {
        type: "object",
        required: ["nombre", "email", "password", "telefono", "negocio"],
        properties: {
          nombre: { type: "string", example: "Ana Pérez" },
          email: { type: "string", example: "ana@correo.ec" },
          password: { type: "string", example: "Trucha-Segura-9", description: "Mínimo 8, no solo números, no común" },
          telefono: { type: "string", example: "0991234567" },
          negocio: { type: "string", example: "Criadero Ana" },
        },
      },
      NuevoLote: {
        type: "object",
        required: ["codigo", "producto", "origen", "cantidadTotal", "precioUnitario", "fechaImportacion", "fechaLlegadaEstimada", "estado"],
        properties: {
          codigo: { type: "string", example: "LOTE-ESP-001" },
          producto: { type: "string", example: "Ova embrionada de trucha arcoíris" },
          origen: { type: "string", example: "España" },
          cantidadTotal: { type: "integer", example: 200000 },
          precioUnitario: { type: "number", example: 0.045 },
          fechaImportacion: { type: "string", format: "date", example: "2026-12-01" },
          fechaLlegadaEstimada: { type: "string", format: "date", example: "2026-12-15" },
          estado: { type: "string", enum: ["planificado", "en_transito", "recibido", "distribuido"] },
          docSanitaria: { type: "string", example: "AGROCALIDAD-2026-123" },
        },
      },
      Lote: {
        allOf: [
          ref("NuevoLote"),
          {
            type: "object",
            properties: {
              id: { type: "string", format: "uuid" },
              disponible: { type: "integer", description: "Ovas sin reservar" },
              foto: { type: "string", nullable: true, description: "URL completa de la foto o null" },
            },
          },
        ],
      },
      PaginaLotes: {
        type: "object",
        properties: {
          count: { type: "integer", example: 45 },
          next: { type: "string", nullable: true, example: "http://192.168.1.15:3000/api/lotes?page=2" },
          previous: { type: "string", nullable: true },
          results: { type: "array", items: ref("Lote") },
        },
      },
      NuevaReserva: {
        type: "object",
        required: ["loteId", "cantidad", "metodoPago", "ubicacionEntrega"],
        properties: {
          loteId: { type: "string", format: "uuid" },
          cantidad: { type: "integer", example: 5000 },
          metodoPago: { type: "string", enum: ["transferencia", "deposito", "efectivo"] },
          requiereFactura: { type: "boolean" },
          facturaNombre: { type: "string" },
          facturaIdentificacion: { type: "string", example: "1712345678" },
          facturaEmail: { type: "string" },
          ubicacionEntrega: { type: "string", example: "Papallacta, vía a Baeza km 3, criadero El Río" },
          latitud: { type: "number", nullable: true, example: -0.3786 },
          longitud: { type: "number", nullable: true, example: -78.1427 },
          estado: { type: "string", enum: ["pendiente", "confirmada", "entregada", "cancelada"], description: "Solo en PUT" },
          fechaEntregaEstimada: { type: "string", format: "date", description: "Solo administrador, en PUT" },
        },
      },
      Reserva: {
        allOf: [
          ref("NuevaReserva"),
          {
            type: "object",
            properties: {
              id: { type: "string", format: "uuid" },
              usuarioId: { type: "string", format: "uuid" },
              total: { type: "number" },
              comprobantePath: { type: "string", nullable: true },
              loteCodigo: { type: "string" },
              producto: { type: "string" },
              usuarioNombre: { type: "string" },
              negocio: { type: "string" },
            },
          },
        ],
      },
    },
  },
  paths: {
    "/salud": { get: { tags: ["Cuentas"], summary: "Comprobar que el servidor responde", responses: { 200: { description: "OK" } } } },
    "/auth/registro": {
      post: {
        tags: ["Cuentas"],
        summary: "Crear cuenta de negociante",
        requestBody: { required: true, content: json(ref("Registro")) },
        responses: {
          201: { description: "Cuenta creada y sesión iniciada", content: json(ref("Sesion")) },
          400: error("Datos inválidos (por campo en «campos»)"),
          409: error("El correo ya está registrado"),
          429: error("Más de 10 registros por minuto desde la misma IP"),
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Cuentas"],
        summary: "Iniciar sesión",
        requestBody: {
          required: true,
          content: json({ type: "object", properties: { email: { type: "string" }, password: { type: "string" } } }),
        },
        responses: {
          200: { description: "Sesión iniciada", content: json(ref("Sesion")) },
          401: error("Correo o contraseña incorrectos"),
          429: error("Más de 5 intentos por minuto desde la misma IP"),
        },
      },
    },
    "/auth/token/refrescar": {
      post: {
        tags: ["Cuentas"],
        summary: "Renovar el token de acceso (rota el refresh)",
        requestBody: { required: true, content: json({ type: "object", properties: { refresh: { type: "string" } } }) },
        responses: { 200: { description: "Par nuevo", content: json(ref("Tokens")) }, 401: error("Refresh vencido o ya usado") },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["Cuentas"],
        summary: "Cerrar sesión (invalida el refresh)",
        requestBody: { content: json({ type: "object", properties: { refresh: { type: "string" } } }) },
        responses: { 204: { description: "Sesión cerrada" } },
      },
    },
    "/auth/perfil": {
      get: { tags: ["Cuentas"], security: privado, summary: "Perfil del usuario del token", responses: { 200: { description: "Perfil", content: json(ref("Perfil")) }, ...erroresComunes } },
    },
    "/lotes": {
      get: {
        tags: ["Lotes"],
        security: privado,
        summary: "Listar lotes (con ?page= se entrega paginado de 20 en 20)",
        parameters: [
          { name: "search", in: "query", schema: { type: "string" }, description: "Busca en código y producto" },
          { name: "estado", in: "query", schema: { type: "string", enum: ["planificado", "en_transito", "recibido", "distribuido"] } },
          { name: "page", in: "query", schema: { type: "integer", minimum: 1 }, description: "Número de página (20 por página)" },
        ],
        responses: {
          200: { description: "Sin page: arreglo de lotes. Con page: objeto paginado", content: json({ oneOf: [{ type: "array", items: ref("Lote") }, ref("PaginaLotes")] }) },
          404: error("La página pedida no existe"),
          ...erroresComunes,
        },
      },
      post: {
        tags: ["Lotes"],
        security: privado,
        summary: "Registrar lote (administrador)",
        requestBody: { required: true, content: json(ref("NuevoLote")) },
        responses: {
          201: { description: "Creado", content: json(ref("Lote")) },
          400: error("Datos inválidos"),
          403: error("Solo el administrador"),
          409: error("Ya existe un lote con ese código"),
          ...erroresComunes,
        },
      },
    },
    "/lotes/{id}": {
      parameters: [idParam],
      get: { tags: ["Lotes"], security: privado, summary: "Ver un lote", responses: { 200: { description: "Lote", content: json(ref("Lote")) }, 404: error("No existe"), ...erroresComunes } },
      put: {
        tags: ["Lotes"],
        security: privado,
        summary: "Actualizar lote (administrador)",
        requestBody: { required: true, content: json(ref("NuevoLote")) },
        responses: { 200: { description: "Actualizado", content: json(ref("Lote")) }, 400: error("Datos inválidos"), 404: error("No existe"), 409: error("Código repetido"), ...erroresComunes },
      },
      delete: { tags: ["Lotes"], security: privado, summary: "Eliminar lote (administrador)", responses: { 204: { description: "Eliminado" }, 404: error("No existe"), 409: error("Tiene reservas"), ...erroresComunes } },
    },
    "/lotes/{id}/foto": {
      parameters: [idParam],
      post: {
        tags: ["Lotes"],
        security: privado,
        summary: "Subir la foto del lote (JPG o PNG, máximo 2 MB)",
        requestBody: {
          required: true,
          content: { "multipart/form-data": { schema: { type: "object", properties: { foto: { type: "string", format: "binary" } }, required: ["foto"] } } },
        },
        responses: { 200: { description: "Lote con la URL de la foto", content: json(ref("Lote")) }, 400: error("No es JPG/PNG o pesa más de 2 MB"), 404: error("No existe"), ...erroresComunes },
      },
    },
    "/reservas": {
      get: { tags: ["Reservas"], security: privado, summary: "Mis reservas (el administrador ve todas)", responses: { 200: { description: "Lista", content: json({ type: "array", items: ref("Reserva") }) }, ...erroresComunes } },
      post: {
        tags: ["Reservas"],
        security: privado,
        summary: "Crear reserva (el dueño se toma del token, nunca del cuerpo)",
        requestBody: { required: true, content: json(ref("NuevaReserva")) },
        responses: { 201: { description: "Creada", content: json(ref("Reserva")) }, 400: error("Datos inválidos o sin ovas suficientes"), 404: error("El lote no existe"), ...erroresComunes },
      },
    },
    "/reservas/{id}": {
      parameters: [idParam],
      get: { tags: ["Reservas"], security: privado, summary: "Ver reserva (la de otro negociante responde 404)", responses: { 200: { description: "Reserva", content: json(ref("Reserva")) }, 404: error("No existe o no es tuya"), ...erroresComunes } },
      put: { tags: ["Reservas"], security: privado, summary: "Actualizar reserva", requestBody: { required: true, content: json(ref("NuevaReserva")) }, responses: { 200: { description: "Actualizada", content: json(ref("Reserva")) }, 400: error("Datos inválidos"), 404: error("No existe o no es tuya"), ...erroresComunes } },
      delete: { tags: ["Reservas"], security: privado, summary: "Eliminar reserva pendiente", responses: { 204: { description: "Eliminada" }, 403: error("Ya no está pendiente"), 404: error("No existe o no es tuya"), ...erroresComunes } },
    },
    "/reservas/{id}/comprobante": {
      parameters: [idParam],
      patch: { tags: ["Comprobantes"], security: privado, summary: "Vincular un comprobante subido", requestBody: { content: json({ type: "object", properties: { ruta: { type: "string" } } }) }, responses: { 200: { description: "Reserva actualizada", content: json(ref("Reserva")) }, 400: error("Comprobante no válido"), ...erroresComunes } },
    },
    "/comprobantes": {
      post: {
        tags: ["Comprobantes"],
        security: privado,
        summary: "Subir la imagen del comprobante (base64 en JSON)",
        requestBody: { content: json({ type: "object", properties: { reservaId: { type: "string" }, base64: { type: "string" }, tipo: { type: "string", example: "image/jpeg" } } }) },
        responses: { 201: { description: "Ruta guardada", content: json({ type: "object", properties: { ruta: { type: "string" } } }) }, ...erroresComunes },
      },
    },
    "/comprobantes/url": {
      get: {
        tags: ["Comprobantes"],
        security: privado,
        summary: "Enlace temporal (1 h) para ver un comprobante",
        parameters: [{ name: "ruta", in: "query", required: true, schema: { type: "string" } }],
        responses: { 200: { description: "URL", content: json({ type: "object", properties: { url: { type: "string" } } }) }, 403: error("No es tuyo"), ...erroresComunes },
      },
    },
  },
};
