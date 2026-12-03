/**
 * Validaciones de entrada del modulo: ordenes de analisis.
 */
import { ESTADO_ORDEN_LISTA } from '../config/constants.js';
import { crearValidador } from './comun.js';

function crear(body = {}) {
  const v = crearValidador();
  v.idMongo('muestra', body.muestra, { requerido: true });
  v.idMongo('analisis', body.analisis, { requerido: true });
  v.texto('proceso', body.proceso, { max: 250 });
  v.texto('observaciones', body.observaciones, { max: 200 });
  return v.resultado();
}

function cambiarEstado(body = {}) {
  const v = crearValidador();
  v.enum('estado', body.estado, ESTADO_ORDEN_LISTA);
  return v.resultado();
}

function resultados(body = {}) {
  const v = crearValidador();

  if (v.arreglo('resultados', body.resultados, { requerido: true, min: 1 })) {
    body.resultados.forEach((resultado, indice) => {
      if (!resultado || typeof resultado !== 'object' || Array.isArray(resultado)) {
        v.agregar(`resultados[${indice}]`, 'debe ser un objeto');
        return;
      }
      v.idMongo(`resultados[${indice}].parametro`, resultado.parametro, {
        requerido: true,
      });
      v.numero(`resultados[${indice}].valor`, resultado.valor, {
        requerido: true,
      });
    });
  }

  return v.resultado();
}

function repetir(body = {}) {
  const v = crearValidador();
  v.texto('observaciones', body.observaciones, { max: 200 });
  return v.resultado();
}

export { crear, cambiarEstado, resultados, repetir };
export default { crear, cambiarEstado, resultados, repetir };
