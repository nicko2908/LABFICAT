/**
 * Validaciones de entrada del modulo: muestras.
 *
 * La compatibilidad entre tipo de muestra, analisis y unidad se valida en
 * muestra.service; aqui solo se valida la forma del cuerpo.
 */
import {
  ESTADO_RECEPCION_MUESTRA,
  OBSERVACIONES_RECEPCION,
} from '../config/constants.js';
import { crearValidador, validarParUbicacion } from './comun.js';

const ESTADOS_RECEPCION = Object.values(ESTADO_RECEPCION_MUESTRA);
const UNIDADES_MEDIDA = ['ml', 'gr'];

const CAMPOS_ACTUALIZABLES = [
  'nombre',
  'descripcion',
  'cantidad_recibida',
  'numero_envases',
  'condiciones_conservacion',
  'motivo_rechazo',
  'observaciones',
  'fecha_recepcion',
  'unidad_medida',
  'matriz',
  'departamento_codigo',
  'municipio_codigo',
  'municipio_recoleccion',
  'direccion_toma',
  'lugar_toma',
  'recolectada_por',
  'procedimiento_muestreo',
  'fecha_hora_recoleccion',
  'observaciones_predefinidas',
];

function validarDatosRecepcion(v, body) {
  v.texto('nombre', body.nombre, { max: 100 });
  v.texto('descripcion', body.descripcion, { max: 255 });
  v.numero('cantidad_recibida', body.cantidad_recibida, {
    requerido: false,
    min: 0,
  });
  v.entero('numero_envases', body.numero_envases, {
    requerido: false,
    min: 1,
  });
  v.texto('condiciones_conservacion', body.condiciones_conservacion, {
    max: 200,
  });
  v.texto('motivo_rechazo', body.motivo_rechazo, { max: 200 });
  v.texto('observaciones', body.observaciones, { max: 200 });
  v.fecha('fecha_recepcion', body.fecha_recepcion, { requerido: false });
  v.enum('unidad_medida', body.unidad_medida, UNIDADES_MEDIDA, {
    requerido: false,
  });
  v.texto('matriz', body.matriz, { max: 100 });
  v.texto('municipio_recoleccion', body.municipio_recoleccion, { max: 100 });
  v.texto('direccion_toma', body.direccion_toma, { max: 200 });
  v.texto('lugar_toma', body.lugar_toma, { max: 200 });
  v.texto('recolectada_por', body.recolectada_por, { max: 150 });
  v.texto('procedimiento_muestreo', body.procedimiento_muestreo, { max: 200 });
  v.fecha('fecha_hora_recoleccion', body.fecha_hora_recoleccion, {
    requerido: false,
  });

  if (
    v.arreglo('observaciones_predefinidas', body.observaciones_predefinidas, {
      requerido: false,
      max: OBSERVACIONES_RECEPCION.length,
    })
  ) {
    if (Array.isArray(body.observaciones_predefinidas)) {
      body.observaciones_predefinidas.forEach((numero, indice) => {
        v.entero(`observaciones_predefinidas[${indice}]`, numero, {
          requerido: true,
          min: 1,
          max: OBSERVACIONES_RECEPCION.length,
        });
      });
    }
  }

  validarParUbicacion(v, body, { requerido: false });
}

function crear(body = {}) {
  const v = crearValidador();

  v.idMongo('solicitud', body.solicitud, { requerido: true });
  v.idMongo('tipo_muestra', body.tipo_muestra, { requerido: true });
  v.fecha('fecha_recepcion', body.fecha_recepcion, { requerido: true });
  v.enum('estado_recepcion', body.estado_recepcion, ESTADOS_RECEPCION);

  if (body.cotizacion !== undefined && body.cotizacion !== null) {
    v.idMongo('cotizacion', body.cotizacion, { requerido: true });
  }
  v.entero('cotizacion_item', body.cotizacion_item, {
    requerido: false,
    min: 1,
  });

  validarDatosRecepcion(v, body);

  return v.resultado();
}

function actualizar(body = {}) {
  const v = crearValidador();

  if (!v.alMenosUno(CAMPOS_ACTUALIZABLES, body)) return v.resultado();

  validarDatosRecepcion(v, body);

  return v.resultado();
}

function cambiarPrioridad(body = {}) {
  const v = crearValidador();
  v.entero('nivel', body.nivel, { requerido: true, min: 1, max: 10 });
  v.texto('motivo', body.motivo, { requerido: true, max: 200 });
  return v.resultado();
}

export { crear, actualizar, cambiarPrioridad, CAMPOS_ACTUALIZABLES };
export default {
  crear,
  actualizar,
  cambiarPrioridad,
  CAMPOS_ACTUALIZABLES,
};
