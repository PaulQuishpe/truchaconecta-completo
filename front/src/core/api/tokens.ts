/**
 * TOKENS DE SESIÓN (semana 6)
 *  - access ("token" en la API): vive 15 min y va en cada petición.
 *  - refresh: vive 7 días y solo sirve para pedir un access nuevo.
 */
export interface Tokens {
  access: string;
  /** Puede faltar en una sesión antigua (entrega anterior, cuando no existía el refresh). */
  refresh: string | null;
}

/** Dónde se guardan los tokens. Se define como contrato para poder probar sin teléfono (principio D). */
export interface AlmacenTokens {
  leer(): Promise<Tokens | null>;
  guardar(tokens: Tokens): Promise<void>;
  borrar(): Promise<void>;
}
