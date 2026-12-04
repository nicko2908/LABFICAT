/**
 * Service del módulo: solicitud.
 *
 * Crea la solicitud y su historial inicial dentro de una misma transaccion.
 */
import ApiError from '../utils/ApiError.js';
import { crearRegexBusqueda } from '../utils/regex.js';
import { paginacion } from '../utils/paginacion.js';
import {
  ESTADO_SOLICITUD,
  ESTADO_SOLICITUD_LISTA,
  ESTADOS_SOLICITUD_HISTORIAL,
  GRUPOS_SOLICITUD,
} from '../config/constants.js';
import Solicitud from '../models/servicios/Solicitud.js';
import HistorialEstadoSolicitud from '../models/servicios/HistorialEstadoSolicitud.js';
import Cliente from '../models/clientes/Cliente.js';
import Analisis from '../models/laboratorio/Analisis.js';
import Cotizacion from '../models/servicios/Cotizacion.js';
import CuponPago from '../models/servicios/CuponPago.js';
import SoportePago from '../models/servicios/SoportePago.js';
import Muestra from '../models/laboratorio/Muestra.js';
import Informe from '../models/calidad/Informe.js';
import { conTransaccion, transicionarSolicitud } from './flujo.service.js';
import { notificarRoles } from './notificacion.service.js';

const POPULATE_SOLICITUD = [
  {
    path: 'cliente',
    select: 'tipo_cliente telefono razon_social nit usuario',
    populate: { path: 'usuario', select: 'nombres apellidos correo' },
  },
  { path: 'analisis', select: 'nombre tarifa_externo activo' },
];

function normalizarAnalisis(analisis) {
  if (!Array.isArray(analisis) || analisis.length === 0) {
    throw ApiError.badRequest('análisis debe ser un arreglo no vacío');
  }

  const ids = analisis.map((id) => String(id));
  if (new Set(ids).size !== ids.length) {
    throw ApiError.badRequest('No se permiten análisis duplicados');
  }

  return ids;
}

/**
 * Crea una solicitud en estado Registrada.
 *
 * @param {{
 *   clienteId: string|import('mongoose').Types.ObjectId,
 *   descripcionInicial?: string|null,
 *   análisis: Array<string|import('mongoose').Types.ObjectId>,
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

  return conTransaccion(async (session) => {
    const cliente = await Cliente.findById(clienteId).session(session);
    if (!cliente) {
      throw ApiError.badRequest('El cliente indicado no existe');
    }

    const analisisDocs = await Analisis.find({
      _id: { $in: ids },
      activo: true,
    }).session(session);

    if (analisisDocs.length !== ids.length) {
      throw ApiError.badRequest('Uno o más análisis no existen o están inactivos');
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

    // Se ejecuta tras la transacción: un fallo de notificación no invalida la solicitud.
    await notificarRoles({
      roles: ['coordinador'],
      tipo: 'SOLICITUD_CREADA',
      titulo: 'Nueva solicitud registrada',
      mensaje: `La solicitud ${solicitud.codigo_solicitud} requiere revisión comercial.`,
      recurso_tipo: 'solicitudes',
      recurso_id: solicitud._id,
      ruta: `/solicitudes/${solicitud._id}`,
    });

    return solicitud;
  });
}

/**
 * Arma el filtro de listado a partir del query string.
 * @param {Record<string, unknown>} query
 * @param {string|null} clienteId
 */
function filtroSolicitudes(query = {}, clienteId = null) {
  const filtro = {};
  const condiciones = [];

  if (query.estado) {
    if (!ESTADO_SOLICITUD_LISTA.includes(query.estado)) {
      throw ApiError.badRequest('estado inválido');
    }
    condiciones.push({ estado: query.estado });
  }

  if (query.grupo) {
    if (!GRUPOS_SOLICITUD.includes(query.grupo)) {
      throw ApiError.badRequest('grupo inválido');
    }
    condiciones.push({
      estado:
        query.grupo === 'historial'
          ? { $in: ESTADOS_SOLICITUD_HISTORIAL }
          : { $nin: ESTADOS_SOLICITUD_HISTORIAL },
    });
  }

  if (condiciones.length > 0) {
    filtro.$and = condiciones;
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
      throw ApiError.badRequest('análisis debe ser un arreglo no vacío');
    }
    const n = await Analisis.countDocuments({ _id: { $in: analisis } });
    if (n !== analisis.length) throw ApiError.badRequest('Uno o más análisis no existen');
  }
}

/**
 * PUT /solicitudes/:id — solo descripción y análisis (no estado).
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
 * GET /solicitudes/:id/historial — línea de tiempo (RF-26).
 * Devuelve también la solicitud para que el controlador autorice.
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
 * GET /solicitudes/mias/:id/documentos.
 *
 * Devuelve solo los documentos realmente asociados a la solicitud del cliente.
 * La vista del detalle usa este payload para mostrar acciones; nunca deduce
 * un botón únicamente a partir del estado de la solicitud.
 */
async function documentosRelacionados(solicitudId, clienteId) {
  const propia = await Solicitud.exists({ _id: solicitudId, cliente: clienteId });
  if (!propia) throw ApiError.notFound('Solicitud no encontrada');

  const [cotizaciones, muestras] = await Promise.all([
    Cotizacion.find({ solicitud: solicitudId })
      .select('_id codigo_cotizacion estado')
      .sort({ createdAt: -1 })
      .lean(),
    Muestra.find({ solicitud: solicitudId }).select('_id').lean(),
  ]);

  const [cupones, informes] = await Promise.all([
    CuponPago.find({ cotizacion: { $in: cotizaciones.map((c) => c._id) } })
      .select('_id codigo_cupon estado')
      .sort({ fecha_solicitud: -1 })
      .lean(),
    Informe.find({ muestra: { $in: muestras.map((m) => m._id) } })
      .select('_id fecha_envio')
      .sort({ fecha_generacion: -1 })
      .lean(),
  ]);

  const pagos = await SoportePago.find({
    cupon: { $in: cupones.map((c) => c._id) },
  })
    .select('_id cupon estado')
    .sort({ fecha_carga: -1 })
    .lean();

  const cotizacion = cotizaciones[0];
  const cupon = cupones[0];
  const informe = informes[0];
  const pago = pagos[0];

  return {
    cotizacion: cotizacion
      ? {
          id: String(cotizacion._id),
          codigo: cotizacion.codigo_cotizacion || null,
          estado: cotizacion.estado,
        }
      : null,
    cupon: cupon
      ? {
          id: String(cupon._id),
          codigo: cupon.codigo_cupon || null,
          estado: cupon.estado,
        }
      : null,
    pago: pago
      ? {
          id: String(pago._id),
          cuponId: String(pago.cupon),
          estado: pago.estado,
        }
      : null,
    informe: informe ? { id: String(informe._id), enviado: Boolean(informe.fecha_envio) } : null,
  };
}

/**
 * PATCH /solicitudes/:id/estado — transición + historial.
 */
async function cambiarEstado(id, { estado, usuario = null, observacion = null, motivoDesistimiento = null } = {}) {
  if (!estado) throw ApiError.badRequest('estado es obligatorio');
  return transicionarSolicitud(id, estado, {
    usuario,
    observacion: observacion || null,
    motivoDesistimiento: motivoDesistimiento || null,
  });
}

export {
  crearSolicitud,
  poblarSolicitud,
  listar,
  obtenerPorId,
  actualizar,
  obtenerHistorial,
  documentosRelacionados,
  cambiarEstado,
};
export default {
  crearSolicitud,
  poblarSolicitud,
  listar,
  obtenerPorId,
  actualizar,
  obtenerHistorial,
  documentosRelacionados,
  cambiarEstado,
};
