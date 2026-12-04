/**
 * Service del módulo: encuesta.
 *
 * Reglas:
 *  - Una sola encuesta por informe (la solicitud queda denormalizada).
 *  - Solo se responde cuando el informe existe y la solicitud esta en
 *    Informe listo o Finalizada.
 *  - Puntajes enteros de 1 a 5.
 *  - recomendaria_servicio es booleano.
 */
import ApiError from '../utils/ApiError.js';
import { paginacion } from '../utils/paginacion.js';
import { ESTADO_SOLICITUD } from '../config/constants.js';
import { parseBoolean } from '../utils/booleanos.js';
import Encuesta from '../models/calidad/Encuesta.js';
import Informe from '../models/calidad/Informe.js';
import Solicitud from '../models/servicios/Solicitud.js';
import { notificarRoles } from './notificacion.service.js';

const POPULATE_ENCUESTA = [
  {
    path: 'informe',
    select: 'muestra fecha_envio fecha_descarga',
    populate: { path: 'muestra', select: 'codigo_muestra solicitud' },
  },
  { path: 'solicitud', select: 'codigo_solicitud estado cliente' },
];

const CAMPOS_PUNTAJE = [
  'satisfaccion_general',
  'tiempo_entrega',
  'atencion_personal',
  'claridad_informe',
];

/**
 * Registra la respuesta de satisfacción del cliente para un informe.
 *
 * @param {{
 *   informeId: string|import('mongoose').Types.ObjectId,
 *   datos: Record<string, unknown>,
 * }} params
 * @returns {Promise<import('mongoose').Document>}
 */
async function responderEncuesta({ informeId, datos = {} }) {
  if (!informeId) throw ApiError.badRequest('informe es obligatorio');

  const informe = await Informe.findById(informeId)
    .select('muestra')
    .populate('muestra', 'codigo_muestra solicitud');
  if (!informe) {
    throw ApiError.badRequest('El informe indicado no existe');
  }

  const solicitudId = informe.muestra?.solicitud;
  if (!solicitudId) {
    throw ApiError.badRequest('El informe no tiene solicitud asociada');
  }

  const solicitud = await Solicitud.findById(solicitudId);
  if (!solicitud) {
    throw ApiError.badRequest('La solicitud del informe no existe');
  }

  const estadosPermitidos = [
    ESTADO_SOLICITUD.INFORME_LISTO,
    ESTADO_SOLICITUD.FINALIZADA,
  ];
  if (!estadosPermitidos.includes(solicitud.estado)) {
    throw ApiError.conflict(
      'La encuesta solo se responde cuando el informe está listo'
    );
  }

  const previa = await Encuesta.exists({ informe: informe._id });
  if (previa) throw ApiError.conflict('El informe ya tiene encuesta');

  const puntajes = {};
  for (const campo of CAMPOS_PUNTAJE) {
    const valor = Number(datos[campo]);
    if (!Number.isInteger(valor) || valor < 1 || valor > 5) {
      throw ApiError.badRequest(`${campo} debe ser un entero entre 1 y 5`);
    }
    puntajes[campo] = valor;
  }

  const recomendaria = parseBoolean(datos.recomendaria_servicio);
  if (recomendaria === null) {
    throw ApiError.badRequest('recomendaria_servicio debe ser booleano');
  }

  const comentarios =
    datos.comentarios === undefined || datos.comentarios === null
      ? null
      : String(datos.comentarios).trim();

  const [encuesta] = await Encuesta.create([
    {
      informe: informe._id,
      solicitud: solicitud._id,
      ...puntajes,
      recomendaria_servicio: recomendaria,
      comentarios,
    },
  ]);

  await notificarRoles({
    roles: ['coordinador'],
    tipo: 'ENCUESTA_RESPONDIDA',
    titulo: 'Nueva encuesta respondida',
    mensaje: 'Un cliente respondió la encuesta de satisfacción de un informe.',
    recurso_tipo: 'encuestas',
    recurso_id: encuesta._id,
    ruta: '/encuestas',
  });

  return encuesta;
}

/** Popula la encuesta con sus referencias. */
function poblarEncuesta(doc) {
  return doc.populate(POPULATE_ENCUESTA);
}

/** GET /encuestas */
async function listar(query = {}) {
  const { page, limit, skip } = paginacion(query);
  const filtro = {};
  if (query.informe) filtro.informe = query.informe;
  if (query.solicitud) filtro.solicitud = query.solicitud;

  const [items, total] = await Promise.all([
    Encuesta.find(filtro)
      .populate(POPULATE_ENCUESTA)
      .sort({ fecha_respuesta: -1 })
      .skip(skip)
      .limit(limit),
    Encuesta.countDocuments(filtro),
  ]);

  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}

/**
 * GET /encuestas/mias
 * Acepta `informe` para consultar la respuesta de un informe puntual.
 */
async function listarMias(clienteId, query = {}) {
  const { page, limit, skip } = paginacion(query);

  const solicitudes = await Solicitud.find({ cliente: clienteId }).select('_id').lean();
  const filtro = { solicitud: { $in: solicitudes.map((solicitud) => solicitud._id) } };
  if (query.informe) filtro.informe = query.informe;

  const [items, total] = await Promise.all([
    Encuesta.find(filtro)
      .populate(POPULATE_ENCUESTA)
      .sort({ fecha_respuesta: -1 })
      .skip(skip)
      .limit(limit),
    Encuesta.countDocuments(filtro),
  ]);

  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}

/** GET /encuestas/:id */
async function obtenerPorId(id) {
  const doc = await Encuesta.findById(id).populate(POPULATE_ENCUESTA);
  if (!doc) throw ApiError.notFound('Encuesta no encontrada');
  return doc;
}

/** Solicitud asociada (para autorizar antes de responder). */
async function obtenerSolicitud(solicitudId) {
  const sol = await Solicitud.findById(solicitudId);
  if (!sol) throw ApiError.badRequest('La solicitud indicada no existe');
  return sol;
}

/** GET /encuestas/resumen/global — promedios 1-5 y % recomendacion. */
async function resumen() {
  const [agg] = await Encuesta.aggregate([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        satisfaccion_general: { $avg: '$satisfaccion_general' },
        tiempo_entrega: { $avg: '$tiempo_entrega' },
        atencion_personal: { $avg: '$atencion_personal' },
        claridad_informe: { $avg: '$claridad_informe' },
        recomiendan: { $sum: { $cond: ['$recomendaria_servicio', 1, 0] } },
      },
    },
  ]);
  return agg || { total: 0 };
}

export {
  responderEncuesta,
  poblarEncuesta,
  listar,
  listarMias,
  obtenerPorId,
  obtenerSolicitud,
  resumen,
};
export default {
  responderEncuesta,
  poblarEncuesta,
  listar,
  listarMias,
  obtenerPorId,
  obtenerSolicitud,
  resumen,
};
