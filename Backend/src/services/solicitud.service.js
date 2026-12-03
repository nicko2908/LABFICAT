/**
 * Service del modulo: solicitud.
 *
 * Crea la solicitud y su historial inicial dentro de una misma transaccion.
 */
import ApiError from '../utils/ApiError.js';
import { crearRegexBusqueda } from '../utils/regex.js';
import { paginacion } from '../utils/paginacion.js';
import { ESTADO_SOLICITUD, ESTADO_SOLICITUD_LISTA, ESTADO_CUPON, TIPO_NOTIFICACION } from '../config/constants.js';
import { ESTADOS_SOLICITUD_NO_ACTIVA } from '../config/estados.js';
import Solicitud from '../models/servicios/Solicitud.js';
import HistorialEstadoSolicitud from '../models/servicios/HistorialEstadoSolicitud.js';
import Cotizacion from '../models/servicios/Cotizacion.js';
import CuponPago from '../models/servicios/CuponPago.js';
import Cliente from '../models/clientes/Cliente.js';
import Analisis from '../models/laboratorio/Analisis.js';
import { conTransaccion, transicionarSolicitud } from './flujo.service.js';
import {
  notificarClienteSolicitud,
  notificarCoordinadores,
} from './notificacion.service.js';

const POPULATE_SOLICITUD = [
  { path: 'cliente', select: 'tipo_cliente telefono razon_social nit usuario' },
  { path: 'analisis', select: 'nombre tarifa_externo activo' },
];

function normalizarAnalisis(analisis) {
  if (!Array.isArray(analisis) || analisis.length === 0) {
    throw ApiError.badRequest('analisis debe ser un arreglo no vacio');
  }

  const ids = analisis.map((id) => String(id));
  if (new Set(ids).size !== ids.length) {
    throw ApiError.badRequest('No se permiten analisis duplicados');
  }

  return ids;
}

/**
 * Crea una solicitud en estado Registrada.
 *
 * @param {{
 *   clienteId: string|import('mongoose').Types.ObjectId,
 *   descripcionInicial?: string|null,
 *   analisis: Array<string|import('mongoose').Types.ObjectId>,
 *   usuarioId?: string|import('mongoose').Types.ObjectId|null,
 * }} params
 * @returns {Promise<import('mongoose').Document>}
 */
async function crearSolicitud({
  clienteId,
  descripcionInicial = null,
  analisis,
  usuarioId = null,
}) {
  const ids = normalizarAnalisis(analisis);

  const creada = await conTransaccion(async (session) => {
    const cliente = await Cliente.findById(clienteId).session(session);
    if (!cliente) {
      throw ApiError.badRequest('El cliente indicado no existe');
    }

    // Una sola solicitud activa por cliente. Los estados finales/desistidos
    // liberan al cliente para crear otra.
    const activa = await Solicitud.findOne({
      cliente: cliente._id,
      estado: { $nin: ESTADOS_SOLICITUD_NO_ACTIVA },
    })
      .select('_id codigo_solicitud estado')
      .session(session);

    if (activa) {
      throw ApiError.conflict(
        'Ya tiene una solicitud activa. Terminela o desista antes de crear otra.',
        {
          solicitud: String(activa._id),
          codigo_solicitud: activa.codigo_solicitud,
          estado: activa.estado,
        }
      );
    }

    const analisisDocs = await Analisis.find({
      _id: { $in: ids },
      activo: true,
    }).session(session);

    if (analisisDocs.length !== ids.length) {
      throw ApiError.badRequest('Uno o mas analisis no existen o estan inactivos');
    }

    const [solicitud] = await Solicitud.create(
      [
        {
          cliente: cliente._id,
          estado: ESTADO_SOLICITUD.REGISTRADA,
          descripcion_inicial: descripcionInicial || null,
          analisis: ids,
        },
      ],
      { session }
    );

    await HistorialEstadoSolicitud.create(
      [
        {
          solicitud: solicitud._id,
          estado: solicitud.estado,
          usuario: usuarioId || null,
          observacion: 'Solicitud registrada',
        },
      ],
      { session }
    );

    return solicitud;
  });

  try {
    await notificarCoordinadores({
      tipo: TIPO_NOTIFICACION.SOLICITUD,
      titulo: 'Nueva solicitud registrada',
      mensaje: `Se registro la solicitud ${creada.codigo_solicitud}.`,
      referencia: { modelo: 'Solicitud', id: creada._id },
    });
  } catch (error) {
    console.error('[solicitud] No se pudo notificar:', error.message);
  }

  return creada;
}

/**
 * Arma el filtro de listado a partir del query string.
 * @param {Record<string, unknown>} query
 * @param {string|null} clienteId
 */
function filtroSolicitudes(query = {}, clienteId = null) {
  const filtro = {};

  if (query.estado) {
    if (!ESTADO_SOLICITUD_LISTA.includes(query.estado)) {
      throw ApiError.badRequest('estado invalido');
    }
    filtro.estado = query.estado;
  }

  if (clienteId) {
    filtro.cliente = clienteId;
  } else if (query.cliente) {
    filtro.cliente = query.cliente;
  }

  const rx = query.search !== undefined ? crearRegexBusqueda(query.search) : null;
  if (rx) filtro.codigo_solicitud = rx;

  return filtro;
}

/** Popula el documento con las referencias del listado/detalle. */
function poblarSolicitud(doc) {
  return doc.populate(POPULATE_SOLICITUD);
}

/**
 * GET /solicitudes y /solicitudes/mias.
 * @param {Record<string, unknown>} query
 * @param {{ clienteId?: string|null }} [opciones]
 */
async function listar(query = {}, { clienteId = null } = {}) {
  const { page, limit, skip } = paginacion(query);
  const filtro = filtroSolicitudes(query, clienteId);

  const [items, total] = await Promise.all([
    Solicitud.find(filtro)
      .populate(POPULATE_SOLICITUD)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Solicitud.countDocuments(filtro),
  ]);

  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}

/** GET /solicitudes/:id */
async function obtenerPorId(id) {
  const doc = await Solicitud.findById(id).populate(POPULATE_SOLICITUD);
  if (!doc) throw ApiError.notFound('Solicitud no encontrada');
  return doc;
}

async function validarReferencias(cliente, analisis) {
  if (cliente) {
    const existe = await Cliente.exists({ _id: cliente });
    if (!existe) throw ApiError.badRequest('El cliente indicado no existe');
  }
  if (analisis) {
    if (!Array.isArray(analisis) || analisis.length === 0) {
      throw ApiError.badRequest('analisis debe ser un arreglo no vacio');
    }
    const n = await Analisis.countDocuments({ _id: { $in: analisis } });
    if (n !== analisis.length) throw ApiError.badRequest('Uno o mas analisis no existen');
  }
}

/**
 * PUT /solicitudes/:id — solo descripcion y analisis (no estado).
 */
async function actualizar(id, body = {}) {
  const actual = await Solicitud.findById(id);
  if (!actual) throw ApiError.notFound('Solicitud no encontrada');
  if (actual.estado !== ESTADO_SOLICITUD.REGISTRADA) {
    throw ApiError.conflict('Solo se puede editar una solicitud en estado Registrada');
  }

  const cambios = {};
  if (body.descripcion_inicial !== undefined) {
    cambios.descripcion_inicial = body.descripcion_inicial;
  }
  if (body.analisis !== undefined) {
    await validarReferencias(null, body.analisis);
    cambios.analisis = body.analisis;
  }
  if (body.cliente !== undefined) {
    await validarReferencias(body.cliente, null);
    cambios.cliente = body.cliente;
  }
  if (Object.keys(cambios).length === 0) {
    throw ApiError.badRequest('No hay campos validos para actualizar');
  }

  const doc = await Solicitud.findByIdAndUpdate(id, cambios, {
    new: true,
    runValidators: true,
  }).populate(POPULATE_SOLICITUD);
  if (!doc) throw ApiError.notFound('Solicitud no encontrada');
  return doc;
}

/**
 * GET /solicitudes/:id/historial — linea de tiempo (RF-26).
 * Devuelve tambien la solicitud para que el controlador autorice.
 */
async function obtenerHistorial(id) {
  const solicitud = await Solicitud.findById(id).select('cliente').lean();
  if (!solicitud) throw ApiError.notFound('Solicitud no encontrada');

  const items = await HistorialEstadoSolicitud.find({ solicitud: id })
    .populate('usuario', 'nombres apellidos correo')
    .sort({ fecha_hora: 1 });

  return { solicitud, items };
}

/**
 * PATCH /solicitudes/:id/estado — transicion + historial.
 */
async function cambiarEstado(id, { estado, usuario = null, observacion = null, motivoDesistimiento = null } = {}) {
  if (!estado) throw ApiError.badRequest('estado es obligatorio');

  const actualizada = await transicionarSolicitud(id, estado, {
    usuario,
    observacion: observacion || null,
    motivoDesistimiento: motivoDesistimiento || null,
  });

  try {
    await notificarClienteSolicitud(id, {
      tipo: TIPO_NOTIFICACION.SOLICITUD,
      titulo: `Solicitud ${estado}`,
      mensaje: `Su solicitud ${actualizada.codigo_solicitud} cambio al estado "${estado}".`,
      referencia: { modelo: 'Solicitud', id: actualizada._id },
    });
  } catch (error) {
    console.error('[solicitud] No se pudo notificar el cambio de estado:', error.message);
  }

  return actualizada;
}

/**
 * PATCH /solicitudes/:id/desistir — desistimiento del cliente.
 *
 * Solo en estados tempranos. Si la solicitud ya tiene pago en verificacion,
 * aprobado o trabajo de laboratorio, la cancelacion la gestiona el coordinador.
 */
const ESTADOS_DESISTIBLES_CLIENTE = [
  ESTADO_SOLICITUD.REGISTRADA,
  ESTADO_SOLICITUD.COTIZADA,
  ESTADO_SOLICITUD.ACEPTADA,
  ESTADO_SOLICITUD.PAGO_RECHAZADO,
];

async function desistirSolicitud({ solicitudId, usuarioId, motivo }) {
  if (!solicitudId) throw ApiError.badRequest('solicitudId es obligatorio');
  if (!motivo || !String(motivo).trim()) {
    throw ApiError.badRequest('El motivo del desistimiento es obligatorio');
  }

  const desistida = await conTransaccion(async (session) => {
    const solicitud = await Solicitud.findById(solicitudId).session(session);
    if (!solicitud) throw ApiError.notFound('Solicitud no encontrada');

    if (!ESTADOS_DESISTIBLES_CLIENTE.includes(solicitud.estado)) {
      throw ApiError.conflict(
        `No se puede desistir una solicitud en estado "${solicitud.estado}". ` +
          'Contacte al coordinador.'
      );
    }

    // Si existe un cupon pendiente o generado, se vence al desistir.
    const cotizaciones = await Cotizacion.find({ solicitud: solicitudId })
      .select('_id')
      .session(session);

    if (cotizaciones.length > 0) {
      await CuponPago.updateMany(
        {
          cotizacion: { $in: cotizaciones.map((cotizacion) => cotizacion._id) },
          estado: { $in: [ESTADO_CUPON.PENDIENTE, ESTADO_CUPON.GENERADO] },
        },
        { $set: { estado: ESTADO_CUPON.VENCIDO } },
        { session }
      );
    }

    return transicionarSolicitud(solicitudId, ESTADO_SOLICITUD.DESISTIDA, {
      session,
      usuario: usuarioId,
      observacion: 'Desistimiento del cliente',
      motivoDesistimiento: String(motivo).trim(),
    });
  });

  try {
    await notificarCoordinadores({
      tipo: TIPO_NOTIFICACION.SOLICITUD,
      titulo: 'Solicitud desistida por el cliente',
      mensaje: `El cliente desistio de la solicitud ${desistida.codigo_solicitud}. Motivo: ${String(motivo).trim()}`,
      referencia: { modelo: 'Solicitud', id: desistida._id },
    });
  } catch (error) {
    console.error('[solicitud] No se pudo notificar el desistimiento:', error.message);
  }

  return desistida;
}

export {
  crearSolicitud,
  poblarSolicitud,
  listar,
  obtenerPorId,
  actualizar,
  obtenerHistorial,
  cambiarEstado,
  desistirSolicitud,
};
export default {
  crearSolicitud,
  poblarSolicitud,
  listar,
  obtenerPorId,
  actualizar,
  obtenerHistorial,
  cambiarEstado,
  desistirSolicitud,
};
