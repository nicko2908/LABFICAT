/**
 * Validaciones de entrada del modulo: solicitudes.
 *
 * - El cliente crea su solicitud sin enviar `cliente` (se deriva del token).
 * - El coordinador debe indicar `cliente`.
 * - La existencia de cliente/analisis y las transiciones se validan en
 *   solicitud.service y flujo.service.
 */
import { ESTADO_SOLICITUD_LISTA } from '../config/constants.js';
import { crearValidador } from './comun.js';

function crear(body = {}, req = {}) {
  const v = crearValidador();
  const rol = req.usuario?.rol;

  if (rol !== 'cliente') {
    v.idMongo('cliente', body.cliente, { requerido: true });
  }

  if (v.arreglo('analisis', body.analisis, { requerido: true, min: 1 })) {
    body.analisis.forEach((id, indice) => {
      v.idMongo(`analisis[${indice}]`, id);
    });
  }

  v.texto('descripcion_inicial', body.descripcion_inicial, { max: 200 });

  return v.resultado();
}

function actualizar(body = {}) {
  const v = crearValidador();

  if (!v.alMenosUno(['cliente', 'descripcion_inicial', 'analisis'], body)) {
    return v.resultado();
  }

  if (body.cliente !== undefined) {
    v.idMongo('cliente', body.cliente, { requerido: true });
  }

  if (body.analisis !== undefined) {
    if (v.arreglo('analisis', body.analisis, { requerido: true, min: 1 })) {
      body.analisis.forEach((id, indice) => {
        v.idMongo(`analisis[${indice}]`, id);
      });
    }
  }

  v.texto('descripcion_inicial', body.descripcion_inicial, { max: 200 });

  return v.resultado();
}

function cambiarEstado(body = {}) {
  const v = crearValidador();
  v.enum('estado', body.estado, ESTADO_SOLICITUD_LISTA);
  v.texto('observacion', body.observacion, { max: 200 });
  v.texto('motivo_desistimiento', body.motivo_desistimiento, { max: 500 });
  return v.resultado();
}

function desistir(body = {}) {
  const v = crearValidador();
  v.texto('motivo', body.motivo, { requerido: true, max: 500 });
  return v.resultado();
}

export { crear, actualizar, cambiarEstado, desistir };
export default { crear, actualizar, cambiarEstado, desistir };
