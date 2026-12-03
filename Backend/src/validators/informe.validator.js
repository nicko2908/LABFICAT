/**
 * Validaciones de entrada del modulo: informes.
 */
import { crearValidador } from './comun.js';

function generar(body = {}) {
  const v = crearValidador();
  v.idMongo('muestra', body.muestra, { requerido: true });
  return v.resultado();
}

export { generar };
export default { generar };
