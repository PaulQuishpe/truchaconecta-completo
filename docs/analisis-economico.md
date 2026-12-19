# Análisis económico y fondo · BORRADOR

> Borrador para la sección 5 del PDF. **Las cifras marcadas con ⚠ son supuestos** que el equipo
> debe reemplazar por sus datos reales y cuadrar con el plan financiero (05). Verifiquen cada fondo
> en su página oficial antes de entregar, como pide la guía.

## Modelo de monetización

Suscripción mensual para criaderos (negociantes) más una comisión pequeña por reserva confirmada.
El importador usa la app sin costo porque es quien atrae la oferta.

| Plan | Qué incluye | Precio ⚠ |
|---|---|---|
| Básico | Reservas, GPS de entrega, comprobantes | $8 / mes |
| Comisión | Por cada reserva confirmada | 1 % del total |

## Costos mensuales de operar

| Concepto | Opción | Costo ⚠ |
|---|---|---|
| Servidor de la API (Docker) | VPS pequeño o plan gratuito | $0 – $6 |
| Base de datos | PostgreSQL en el mismo servidor o Supabase Free | $0 |
| HTTPS | Certificado/túnel gratuito | $0 |
| Dominio | .ec o .com | ~$1,5 (prorrateado) |
| Cuenta Google Play | $25 una sola vez | ~$2 (prorrateado 1 año) |
| Soporte y mantenimiento | horas del equipo | $40 |
| **Total** | | **≈ $50 / mes** |

## Punto de equilibrio

Ingreso por criadero ≈ $8 + comisión (ej. reserva promedio de $1.200 × 1 % = $12 al año ≈ $1/mes) ≈ **$9/mes**.

Punto de equilibrio = costos fijos / ingreso por cliente = 50 / 9 ≈ **6 criaderos suscritos**.

## Fuente de financiamiento

| Fuente | Por qué encaja | Monto | Uso | Requisitos que ya cumplimos | Qué falta |
|---|---|---|---|---|---|
| **Autofinanciamiento y preventas** (elegida) | Producto de nicho con costo de operación bajo; 6 criaderos cubren los costos | 3 meses de suscripción adelantada a 6–10 criaderos ≈ $150–$240 ⚠ | Google Play, dominio, 6 meses de servidor | Producto funcionando, APK | Cartas de intención de criaderos |
| FonQuito · ConQuito (2027) | Categoría Servicios Tecnológicos Digitales | $25.000 ⚠ | Equipo de ventas, versión iOS, pagos en línea | Prototipo funcional | RUC/emprendimiento formal, plan de negocio; la edición 2026 cerró el 7 de abril de 2026 |
| Crédito Joven Productivo · BanEcuador | Montos pequeños con gracia de 6 meses | $3.000 ⚠ | Capital de trabajo inicial | — | Título de tercer nivel registrado en SENESCYT |

**Cronograma:** dic 2026 preventas con criaderos piloto → ene–mar 2027 operación y métricas →
convocatoria FonQuito 2027 (fecha por confirmar en conquito.org.ec).

**Justificación:** no se busca capital de riesgo: es un negocio de nicho con mercado acotado
(criaderos de trucha de la Sierra). Con recursos propios y preventas se llega al punto de equilibrio
sin deuda; el fondo concursable queda para crecer.
