import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { mensajeDeError, resumenErrores } from "@/shared/errores";

import { actualizarLote, crearLote, eliminarLote, obtenerLotePorId } from "../../composicion";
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
  const [errores, setErrores] = useState<ErroresLote>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [cargando, setCargando] = useState(id !== undefined);
  const [guardando, setGuardando] = useState(false);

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
      const resultado = id === undefined ? await crearLote.ejecutar(datos) : await actualizarLote.ejecutar(id, datos);
      if (!resultado.ok) {
        setErrores(resultado.errores);
        setErrorGeneral(resumenErrores(resultado.errores));
        return;
      }
      setErrores({});
      router.back();
    } catch (e) {
      setErrorGeneral(mensajeDeError(e));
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

  return { datos, errores, errorGeneral, cargando, guardando, cambiar, guardar, eliminar };
}
