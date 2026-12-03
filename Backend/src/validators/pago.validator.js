/**
 * Validaciones de entrada del modulo: pagos.
 *
 * El comprobante no se almacena: solo se registra la referencia externa y las
 * observaciones. Las reglas de vigencia, estado del cupon y pertenencia viven
 * en pago.service y utils/propietario.
 */
import { ESTADO_SOPORTE_PAGO } from '../config/constants.js';
import { crearValidador } from './comun.js';

function cargar(body = {}) {
  const v = crearValidador();
  v.idMongo('cupon', body.cupon, { requerido: true });
  v.texto('referencia_externa', body.referencia_externa, { max: 100 });
  v.texto('observaciones', body.observaciones, { max: 200 });
  return v.resultado();
}

function reenviar(body = {}) {
  const v = crearValidador();

  if (!v.alMenosUno(['referencia_externa', 'observaciones'], body)) {
    return v.resultado();
  }

  v.texto('referencia_externa', body.referencia_externa, { max: 100 });
  v.texto('observaciones', body.observaciones, { max: 200 });

  return v.resultado();
}

function validar(body = {}) {
  const v = crearValidador();
  v.enum('decision', body.decision, [
    ESTADO_SOPORTE_PAGO.APROBADO,
    ESTADO_SOPORTE_PAGO.RECHAZADO,
  ]);
  v.texto('observaciones', body.observaciones, { max: 200 });
  return v.resultado();
}

export { cargar, reenviar, validar };
export default { cargar, reenviar, validar };
