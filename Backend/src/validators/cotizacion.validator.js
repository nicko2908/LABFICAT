/**
 * Validaciones de entrada del modulo: cotizaciones.
 */
import { ESTADO_COTIZACION } from '../config/constants.js';
import { crearValidador } from './comun.js';

function validarEstructura(v, body) {
  if (body.items !== undefined) {
    v.arreglo('items', body.items, { requerido: true, min: 1 });
  }
  if (body.detalle !== undefined) {
    v.arreglo('detalle', body.detalle, { requerido: true, min: 1 });
  }
  v.texto('observaciones_propuesta', body.observaciones_propuesta, { max: 1000 });
  v.fecha('fecha_validez', body.fecha_validez, { requerido: false });
}

function crear(body = {}) {
  const v = crearValidador();
  v.idMongo('solicitud', body.solicitud, { requerido: true });

  if (body.items === undefined && body.detalle === undefined) {
    v.agregar('items', 'debe enviar items o detalle');
  }

  validarEstructura(v, body);
  return v.resultado();
}

function actualizar(body = {}) {
  const v = crearValidador();

  if (
    !v.alMenosUno(
      ['items', 'detalle', 'observaciones_propuesta', 'fecha_validez'],
      body
    )
  ) {
    return v.resultado();
  }

  validarEstructura(v, body);
  return v.resultado();
}

function decidir(body = {}) {
  const v = crearValidador();
  v.enum('decision', body.decision, [
    ESTADO_COTIZACION.ACEPTADA,
    ESTADO_COTIZACION.RECHAZADA,
  ]);

  if (body.decision === ESTADO_COTIZACION.ACEPTADA) {
    v.texto('firma_base64', body.firma_base64, {
      requerido: true,
      min: 20,
      trim: false,
    });
  }
  if (body.decision === ESTADO_COTIZACION.RECHAZADA) {
    v.texto('motivo_rechazo', body.motivo_rechazo, {
      requerido: true,
      max: 500,
    });
  }

  v.texto('firma_ip', body.firma_ip, { max: 45 });
  return v.resultado();
}

export { crear, actualizar, decidir };
export default { crear, actualizar, decidir };
