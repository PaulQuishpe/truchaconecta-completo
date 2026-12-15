import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { Alert } from "react-native";

import { useAuth } from "@/modules/auth/presentation/AuthContext";
import { haptico, servicioCompartir, servicioNotificaciones } from "@/modules/perifericos/composicion";
import { mensajeDeReserva } from "@/modules/perifericos/domain/logica/formatoCompartir";
import { useUbicacion } from "@/modules/perifericos/presentation/hooks/useUbicacion";
import { obtenerLotePorId } from "@/modules/lotes/composicion";
import type { Lote } from "@/modules/lotes/domain/entities/Lote";
import { mensajeDeError, resumenErrores } from "@/shared/errores";

import {
  actualizarReserva,
  crearReserva,
  eliminarReserva,
  obtenerReservaPorId,
  obtenerUrlComprobante,
  subirComprobante,
} from "../../composicion";
import { TIPOS_COMPROBANTE } from "../../application/usecases/SubirComprobante";
import type { Reserva } from "../../domain/entities/Reserva";
import type { DatosReserva, ErroresReserva } from "../../domain/rules/validarReserva";

export type ComprobanteLocal = { uri: string; base64: string; tipo: string };

// Con loteId = reserva nueva sobre ese lote. Con id = ver o editar una reserva existente.
export function useFormularioReserva({ loteId, id }: { loteId?: string; id?: string }) {
  const router = useRouter();
  const { perfil, esAdmin } = useAuth();

  const [datos, setDatos] = useState<DatosReserva>({
    loteId: loteId ?? "",
    cantidad: "",
    metodoPago: "transferencia",
    ubicacionEntrega: "",
    latitud: "",
    longitud: "",
    requiereFactura: false,
    facturaNombre: "",
    facturaIdentificacion: "",
    facturaEmail: perfil?.email ?? "",
    fechaEntregaEstimada: "",
    estado: "pendiente",
  });
  const [errores, setErrores] = useState<ErroresReserva>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [lote, setLote] = useState<Lote | null>(null);
  const [reserva, setReserva] = useState<Reserva | null>(null);
  const [comprobante, setComprobante] = useState<ComprobanteLocal | null>(null);
  const [urlComprobante, setUrlComprobante] = useState<string | null>(null);

  useEffect(() => {
    async function cargarInicial() {
      try {
        if (id !== undefined) {
          const existente = await obtenerReservaPorId.ejecutar(id);
          if (!existente) {
            setErrorGeneral("Esta reserva ya no existe.");
            return;
          }
          setReserva(existente);
          setDatos({
            loteId: existente.loteId,
            cantidad: String(existente.cantidad),
            metodoPago: existente.metodoPago,
            ubicacionEntrega: existente.ubicacionEntrega,
            latitud: existente.latitud != null ? String(existente.latitud) : "",
            longitud: existente.longitud != null ? String(existente.longitud) : "",
            requiereFactura: existente.requiereFactura,
            facturaNombre: existente.facturaNombre,
            facturaIdentificacion: existente.facturaIdentificacion,
            facturaEmail: existente.facturaEmail,
            fechaEntregaEstimada: existente.fechaEntregaEstimada ?? "",
            estado: existente.estado,
          });
          setLote(await obtenerLotePorId.ejecutar(existente.loteId));
          if (existente.comprobantePath) {
            setUrlComprobante(await obtenerUrlComprobante.ejecutar(existente.comprobantePath).catch(() => null));
          }
        } else if (loteId !== undefined) {
          const encontrado = await obtenerLotePorId.ejecutar(loteId);
          if (!encontrado) setErrorGeneral("Este lote ya no existe.");
          setLote(encontrado);
        }
      } catch (e) {
        setErrorGeneral(mensajeDeError(e));
      } finally {
        setCargando(false);
      }
    }
    void cargarInicial();
  }, [id, loteId]);

  function cambiar<K extends keyof DatosReserva>(campo: K, valor: DatosReserva[K]) {
    setDatos((anterior) => ({ ...anterior, [campo]: valor }));
  }

  // --- Semana 7: GPS ("Usar mi ubicación") ---
  const gps = useUbicacion();
  async function usarMiUbicacion() {
    const punto = await gps.obtener(); // pide permiso, lee el GPS y vibra
    if (!punto) return; // el mensaje de error queda en gps.error
    setDatos((d) => ({ ...d, latitud: String(punto.latitud), longitud: String(punto.longitud) }));
    setErrores((e) => ({ ...e, latitud: undefined, longitud: undefined }));
  }

  /** Semana 7: menú Compartir con el enlace a Google Maps del punto de entrega. */
  function compartir() {
    if (!reserva) return;
    void servicioCompartir.compartir(
      mensajeDeReserva({
        loteCodigo: reserva.loteCodigo,
        cantidad: reserva.cantidad,
        ubicacionEntrega: reserva.ubicacionEntrega,
        latitud: reserva.latitud ?? null,
        longitud: reserva.longitud ?? null,
      }),
    );
  }

  /** Vibración de éxito y notificación local al guardar (una falla aquí nunca bloquea el guardado). */
  function avisarGuardado(titulo: string) {
    void haptico.exito();
    void servicioNotificaciones.avisar(titulo, `${Number(datos.cantidad).toLocaleString("es")} ovas · ${lote?.codigo ?? ""}`);
  }

  async function elegirImagen(origen: "galeria" | "camara") {
    try {
      if (origen === "camara") {
        const permiso = await ImagePicker.requestCameraPermissionsAsync();
        if (!permiso.granted) {
          Alert.alert("Permiso necesario", "Permite el acceso a la cámara para fotografiar el comprobante.");
          return;
        }
      }
      const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.6, base64: true };
      const resultado =
        origen === "camara"
          ? await ImagePicker.launchCameraAsync(opciones)
          : await ImagePicker.launchImageLibraryAsync(opciones);
      if (resultado.canceled) return;
      const imagen = resultado.assets[0];
      if (!imagen.base64) {
        setErrorGeneral("No se pudo leer la imagen. Inténtalo de nuevo.");
        return;
      }
      const tipo = imagen.mimeType && TIPOS_COMPROBANTE.includes(imagen.mimeType) ? imagen.mimeType : "image/jpeg";
      setComprobante({ uri: imagen.uri, base64: imagen.base64, tipo });
      setErrores((e) => ({ ...e, comprobante: undefined }));
    } catch {
      setErrorGeneral("No se pudo abrir la imagen.");
    }
  }

  const tieneComprobante = comprobante !== null || reserva?.comprobantePath != null;

  async function guardar(estadoForzado?: DatosReserva["estado"]) {
    if (!perfil) return;
    setGuardando(true);
    setErrorGeneral(null);
    const datosAGuardar = estadoForzado ? { ...datos, estado: estadoForzado } : datos;
    try {
      if (id === undefined) {
        // Reserva nueva: primero se crea y luego se sube el comprobante.
        const resultado = await crearReserva.ejecutar(perfil.id, datosAGuardar, comprobante !== null);
        if (!resultado.ok) {
          setErrores(resultado.errores);
          setErrorGeneral(resumenErrores(resultado.errores));
          void haptico.error();
          return;
        }
        avisarGuardado("Reserva creada");
        if (comprobante) {
          try {
            await subirComprobante.ejecutar(resultado.reserva, comprobante.base64, comprobante.tipo);
          } catch (e) {
            Alert.alert(
              "Reserva guardada",
              `No se pudo subir el comprobante: ${mensajeDeError(e)}\nAbre la reserva para volver a intentarlo.`,
            );
          }
        }
      } else if (reserva) {
        // Reserva existente: si hay comprobante nuevo se sube antes, para que la regla de confirmación lo vea.
        if (comprobante) {
          await subirComprobante.ejecutar(reserva, comprobante.base64, comprobante.tipo);
        }
        const resultado = await actualizarReserva.ejecutar(id, datosAGuardar, { esAdmin, tieneComprobante });
        if (!resultado.ok) {
          setErrores(resultado.errores);
          setErrorGeneral(resumenErrores(resultado.errores));
          void haptico.error();
          return;
        }
        avisarGuardado(resultado.reserva.estado === "cancelada" ? "Reserva cancelada" : "Reserva actualizada");
      }
      router.back();
    } catch (e) {
      setErrorGeneral(mensajeDeError(e));
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar() {
    if (id === undefined) return;
    try {
      await eliminarReserva.ejecutar(id);
      router.back();
    } catch (e) {
      setErrorGeneral(mensajeDeError(e));
    }
  }

  // Lo que queda del lote: si edito mi propia reserva, mis ovas vuelven a estar disponibles.
  const disponible = lote
    ? lote.disponible + (reserva && reserva.estado !== "cancelada" ? reserva.cantidad : 0)
    : 0;
  const cantidadNumero = Number(datos.cantidad);
  const totalEstimado =
    lote && Number.isInteger(cantidadNumero) && cantidadNumero > 0 ? cantidadNumero * lote.precioUnitario : 0;
  const editable = id === undefined || esAdmin || reserva?.estado === "pendiente";

  return {
    datos,
    errores,
    errorGeneral,
    cargando,
    guardando,
    lote,
    reserva,
    comprobante,
    urlComprobante,
    tieneComprobante,
    disponible,
    totalEstimado,
    editable,
    esAdmin,
    cambiar,
    elegirImagen,
    guardar,
    eliminar,
    gps,
    usarMiUbicacion,
    compartir,
  };
}
