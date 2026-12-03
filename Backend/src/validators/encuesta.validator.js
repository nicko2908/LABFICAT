/**
 * Validaciones de entrada del modulo: encuestas.
 */
import { crearValidador } from './comun.js';

const CAMPOS_PUNTAJE = [
  'satisfaccion_general',
  'tiempo_entrega',
  'atencion_personal',
  'claridad_informe',
];

function responder(body = {}) {
  const v = crearValidador();
  v.idMongo('solicitud', body.solicitud, { requerido: true });

  for (const campo of CAMPOS_PUNTAJE) {
    v.entero(campo, body[campo], { requerido: true, min: 1, max: 5 });
  }

  v.booleano('recomendaria_servicio', body.recomendaria_servicio, {
    requerido: true,
  });
  v.texto('comentarios', body.comentarios, { max: 500 });

  return v.resultado();
}

export { responder };
export default { responder };
