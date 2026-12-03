/**
 * Validaciones de entrada del modulo: cupones.
 *
 * Las reglas de negocio (cotizacion ACEPTADA, cliente externo, valor igual al
 * total, un solo cupon) viven en cupon.service.
 */
import { ESTADO_CUPON } from '../config/constants.js';
import { crearValidador } from './comun.js';

function crear(body = {}) {
  const v = crearValidador();
  v.idMongo('cotizacion', body.cotizacion, { requerido: true });
  v.numero('valor', body.valor, { requerido: false, min: 0 });
  return v.resultado();
}

function generar(body = {}) {
  const v = crearValidador();
  v.texto('codigo_cupon', body.codigo_cupon, { requerido: true, max: 45 });
  return v.resultado();
}

function cambiarEstado(body = {}) {
  const v = crearValidador();
  v.enum('estado', body.estado, [ESTADO_CUPON.UTILIZADO, ESTADO_CUPON.VENCIDO]);
  return v.resultado();
}

export { crear, generar, cambiarEstado };
export default { crear, generar, cambiarEstado };
