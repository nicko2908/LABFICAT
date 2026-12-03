/**
 * Validaciones de entrada del modulo: reclamaciones.
 */
import { ESTADO_RECLAMACION_LISTA } from '../config/constants.js';
import { crearValidador } from './comun.js';

function crear(body = {}) {
  const v = crearValidador();
  v.idMongo('solicitud', body.solicitud, { requerido: true });
  v.texto('motivo', body.motivo, { requerido: true, max: 500 });

  if (body.evidencias !== undefined) {
    v.agregar(
      'evidencias',
      'las evidencias se adjuntan con POST /reclamaciones/:id/evidencias'
    );
  }

  return v.resultado();
}

function cambiarEstado(body = {}) {
  const v = crearValidador();
  v.enum('estado', body.estado, ESTADO_RECLAMACION_LISTA);
  return v.resultado();
}

export { crear, cambiarEstado };
export default { crear, cambiarEstado };
