import { ActualizarLote } from "./application/usecases/ActualizarLote";
import { CrearLote } from "./application/usecases/CrearLote";
import { EliminarLote } from "./application/usecases/EliminarLote";
import { ObtenerLotePorId } from "./application/usecases/ObtenerLotePorId";
import { ObtenerLotes } from "./application/usecases/ObtenerLotes";
import { LoteRepositoryApi } from "./infrastructure/repositories/LoteRepositoryApi";

// Único lugar donde se decide qué implementación concreta se usa.
// Antes: new LoteRepositorySupabase()  ·  Ahora: el servidor propio.
const repositorio = new LoteRepositoryApi();

export const crearLote = new CrearLote(repositorio);
export const actualizarLote = new ActualizarLote(repositorio);
export const obtenerLotes = new ObtenerLotes(repositorio);
export const obtenerLotePorId = new ObtenerLotePorId(repositorio);
export const eliminarLote = new EliminarLote(repositorio);
