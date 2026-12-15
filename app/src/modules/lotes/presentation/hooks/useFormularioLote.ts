import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";

import { ErrorApi } from "@/core/api/clienteApi";
import { haptico, servicioNotificaciones } from "@/modules/perifericos/composicion";
import { mensajeDeError, resumenErrores } from "@/shared/errores";

import { actualizarLote, crearLote, eliminarLote, obtenerLotePorId, subirFotoLote } from "../../composicion";
import type { FotoParaSubir } from "../../domain/entities/Lote";
import type { DatosLote, ErroresLote } from "../../domain/rules/validarLote";

const DATOS_VACIOS: DatosLote = {
  codigo: "",
  producto: "Ova embrionada de trucha arcoíris",
  origen: "España",
  cantidadTotal: "",
  precioUnitario: "",
  fechaImportacion: "",
  fechaLlegadaEstimada: "",
  estado: "planificado",
  docSanitaria: "",
};

// Sin id = crear un lote nuevo. Con id = editar el lote que ya existe.
export function useFormularioLote(id?: string) {
  const router = useRouter();
  const [datos, setDatos] = useState<DatosLote>(DATOS_VACIOS);
  const [errores, setErrores] = useState<ErroresLote & { foto?: string }>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [cargando, setCargando] = useState(id !== undefined);
  const [guardando, setGuardando] = useState(false);

  // --- Semana 7: foto ---
  // fotoPendiente: elegida en el teléfono, todavía NO enviada (se sube al pulsar Guardar).
  const [fotoPendiente, setFotoPendiente] = useState<FotoParaSubir | null>(null);
  // fotoActual: URL de la foto que el lote ya tiene en el servidor.
  const [fotoActual, setFotoActual] = useState<string | null>(null);
  // Si el lote se creó pero la foto falló, el reintento debe ACTUALIZAR ese lote y no crear
  // otro (daría 409 por código repetido). Por eso se recuerda su id.
  const idGuardado = useRef<string | undefined>(id);

  useEffect(() => {
    if (id === undefined) return;
    obtenerLotePorId
      .ejecutar(id)
      .then((lote) => {
        if (!lote) {
          setErrorGeneral("Este lote ya no existe.");
          return;
        }
        setDatos({
          codigo: lote.codigo,
          producto: lote.producto,
          origen: lote.origen,
          cantidadTotal: String(lote.cantidadTotal),
          precioUnitario: String(lote.precioUnitario),
          fechaImportacion: lote.fechaImportacion,
          fechaLlegadaEstimada: lote.fechaLlegadaEstimada,
          estado: lote.estado,
          docSanitaria: lote.docSanitaria,
        });
        setFotoActual(lote.foto ?? null);
      })
      .catch((e) => setErrorGeneral(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, [id]);

  function cambiar<K extends keyof DatosLote>(campo: K, valor: DatosLote[K]) {
    setDatos((anterior) => ({ ...anterior, [campo]: valor }));
  }

  async function guardar() {
    setGuardando(true);
    setErrorGeneral(null);
    try {
      const existente = idGuardado.current;
      // 1. Guardar los datos del lote.
      const resultado = existente === undefined ? await crearLote.ejecutar(datos) : await actualizarLote.ejecutar(existente, datos);
      if (!resultado.ok) {
        setErrores(resultado.errores);
        setErrorGeneral(resumenErrores(resultado.errores));
        void haptico.error();
        return;
      }
      idGuardado.current = resultado.lote.id;
      setErrores({});

      // 2. Subir la foto si se eligió una nueva (segunda petición, multipart).
      if (fotoPendiente) {
        const conFoto = await subirFotoLote.ejecutar(resultado.lote.id, fotoPendiente);
        setFotoPendiente(null);
        setFotoActual(conFoto.foto ?? null);
      }

      // 3. Todo salió bien: vibración de éxito y notificación local.
      void haptico.exito();
      void servicioNotificaciones.avisar(
        existente === undefined ? "Lote creado" : "Lote actualizado",
        `${resultado.lote.codigo} · ${resultado.lote.cantidadTotal.toLocaleString("es")} ovas`,
      );
      router.back();
    } catch (e) {
      void haptico.error();
      if (e instanceof ErrorApi && Object.keys(e.campos).length > 0) {
        // 409 (código repetido) o 400 de la foto: el mensaje va junto a su casilla.
        setErrores(e.campos);
        setErrorGeneral(e.campos.foto ? null : resumenErrores(e.campos));
      } else {
        setErrorGeneral(mensajeDeError(e));
      }
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(): Promise<boolean> {
    if (id === undefined) return false;
    try {
      await eliminarLote.ejecutar(id);
      router.back();
      return true;
    } catch (e) {
      setErrorGeneral(mensajeDeError(e));
      return false;
    }
  }

  return {
    datos,
    errores,
    errorGeneral,
    cargando,
    guardando,
    cambiar,
    guardar,
    eliminar,
    fotoPendiente,
    setFotoPendiente,
    fotoActual,
  };
}
