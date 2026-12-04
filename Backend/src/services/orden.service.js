/**
 * Service del módulo: orden de análisis.
 *
 * Reglas:
 *  - Solo sobre muestras ACEPTADAS de solicitudes En analisis.
 *  - El análisis debe pertenecer a la solicitud.
 *  - No puede haber dos órdenes activas para la misma muestra + análisis.
 *  - Para finalizar se requieren todos los resultados de los parámetros.
 *  - Solo se repite una orden INVALIDADA.
 */
import ApiError from '../utils/ApiError.js';
import { paginacion } from '../utils/paginacion.js';
import {
  ESTADO_ORDEN,
  ESTADO_ORDEN_LISTA,
  ESTADO_RECEPCION_MUESTRA,
  ESTADO_SOLICITUD,
} from '../config/constants.js';
import { puedeTransicionarOrden } from '../config/estados.js';
import OrdenAnalisis from '../models/laboratorio/OrdenAnalisis.js';
import Muestra from '../models/laboratorio/Muestra.js';
import Analisis from '../models/laboratorio/Analisis.js';
import Solicitud from '../models/servicios/Solicitud.js';
import Cotizacion from '../models/servicios/Cotizacion.js';
import { notificarCliente, notificarRoles } from './notificacion.service.js';

const POPULATE_ORDEN = [
  { path: 'muestra', select: 'codigo_muestra estado_recepcion prioridad solicitud' },
  { path: 'analisis', select: 'nombre tarifa_externo' },
  { path: 'usuario', select: 'nombres apellidos correo' },
  { path: 'resultados.parametro', select: 'nombre unidad_medida' },
  { path: 'orden_anterior', select: 'numero_iteracion estado' },
];

async function validarResultadosCompletos(orden) {
  const analisis = await Analisis.findById(orden.analisis)
    .select('parametros')
    .lean();

  if (!analisis) throw ApiError.badRequest('El análisis de la orden no existe');

  const requeridos = (analisis.parametros || []).map((id) => String(id));
  if (requeridos.length === 0) return;

  const entregados = new Set(
    (orden.resultados || []).map((resultado) => String(resultado.parametro))
  );
  const faltantes = requeridos.filter((id) => !entregados.has(id));

  if (faltantes.length > 0) {
    throw ApiError.badRequest(
      'Faltan resultados para uno o más parámetros del análisis'
    );
  }
}

/**
 * Crea una orden de análisis.
 *
 * @param {{
 *   muestraId: string|import('mongoose').Types.ObjectId,
 *   analisisId: string|import('mongoose').Types.ObjectId,
 *   usuarioId: string|import('mongoose').Types.ObjectId,
 *   proceso?: string|null,
 *   observaciones?: string|null,
 * }} params
 * @returns {Promise<import('mongoose').Document>}
 */
async function crearOrden({
  muestraId,
  analisisId,
  usuarioId,
  proceso = null,
  observaciones = null,
}) {
  if (!muestraId) throw ApiError.badRequest('muestra es obligatoria');
  if (!analisisId) throw ApiError.badRequest('análisis es obligatorio');
  if (!usuarioId) throw ApiError.unauthorized();

  const muestra = await Muestra.findById(muestraId);
  if (!muestra) throw ApiError.badRequest('La muestra indicada no existe');
  if (muestra.estado_recepcion !== ESTADO_RECEPCION_MUESTRA.ACEPTADA) {
    throw ApiError.conflict('Solo se crean órdenes sobre muestras ACEPTADAS');
  }

  const solicitud = await Solicitud.findById(muestra.solicitud);
  if (!solicitud) {
    throw ApiError.badRequest('La solicitud de la muestra no existe');
  }
  if (solicitud.estado !== ESTADO_SOLICITUD.EN_ANALISIS) {
    throw ApiError.conflict('La solicitud no está en estado En análisis');
  }

  const analisis = await Analisis.findById(analisisId);
  if (!analisis) throw ApiError.badRequest('El análisis indicado no existe');
  if (!analisis.activo) throw ApiError.badRequest('El análisis indicado está inactivo');

  // La orden debe usar un ensayo del ITEM de la cotización de la muestra.
  // Para datos legados sin cotización se cae al listado de la solicitud.
  let analisisDelItem = null;
  if (muestra.cotizacion) {
    const cotizacion = await Cotizacion.findById(muestra.cotizacion).lean();
    if (cotizacion) {
      const items = Array.isArray(cotizacion.items) && cotizacion.items.length > 0
        ? cotizacion.items
        : [{ numero: 1, detalle: cotizacion.detalle || [] }];
      const item = items.find(
        (i) => Number(i.numero) === Number(muestra.cotizacion_item || 1)
      );
      analisisDelItem = new Set(
        (item?.detalle || []).map((linea) => String(linea.analisis))
      );
    }
  }

  const pertenece = analisisDelItem
    ? analisisDelItem.has(String(analisis._id))
    : (solicitud.analisis || []).some((id) => String(id) === String(analisis._id));

  if (!pertenece) {
    throw ApiError.badRequest('El análisis indicado no pertenece al item de la muestra');
  }

  if (
    analisis.tipos_muestra &&
    analisis.tipos_muestra.length > 0 &&
    !analisis.tipos_muestra.some(
      (id) => String(id) === String(muestra.tipo_muestra)
    )
  ) {
    throw ApiError.badRequest('El tipo de muestra no corresponde al análisis');
  }

  if (
    muestra.unidad_medida &&
    analisis.unidad_cantidad &&
    analisis.unidad_cantidad !== muestra.unidad_medida
  ) {
    throw ApiError.badRequest('La unidad de medida no corresponde al análisis');
  }

  const activa = await OrdenAnalisis.findOne({
    muestra: muestra._id,
    analisis: analisis._id,
    estado: { $ne: ESTADO_ORDEN.INVALIDADA },
  });
  if (activa) {
    throw ApiError.conflict(
      'Ya existe una orden activa para este análisis y esta muestra'
    );
  }

  return OrdenAnalisis.create({
    muestra: muestra._id,
    analisis: analisis._id,
    usuario: usuarioId,
    proceso: proceso || null,
    observaciones: observaciones || null,
  });
}

/**
 * Avanza el estado de una orden validando la transición.
 *
 * @param {{
 *   ordenId: string|import('mongoose').Types.ObjectId,
 *   estadoNuevo: string,
 * }} params
 * @returns {Promise<import('mongoose').Document>}
 */
async function avanzarEstadoOrden({ ordenId, estadoNuevo }) {
  if (!ordenId) throw ApiError.badRequest('orden es obligatoria');
  if (!ESTADO_ORDEN_LISTA.includes(estadoNuevo)) {
    throw ApiError.badRequest('estado inválido');
  }

  const orden = await OrdenAnalisis.findById(ordenId);
  if (!orden) throw ApiError.notFound('Orden no encontrada');

  if (orden.estado === estadoNuevo) return orden;

  if (!puedeTransicionarOrden(orden.estado, estadoNuevo)) {
    throw ApiError.conflict(
      `Transicion invalida de orden: "${orden.estado}" -> "${estadoNuevo}"`
    );
  }

  if (estadoNuevo === ESTADO_ORDEN.FINALIZADA) {
    await validarResultadosCompletos(orden);
  }

  const cambios = { estado: estadoNuevo };
  if (estadoNuevo === ESTADO_ORDEN.EN_PROCESO && !orden.fecha_inicio) {
    cambios.fecha_inicio = new Date();
  }
  if (
    (estadoNuevo === ESTADO_ORDEN.FINALIZADA ||
      estadoNuevo === ESTADO_ORDEN.INVALIDADA) &&
    !orden.fecha_fin
  ) {
    cambios.fecha_fin = new Date();
  }

  const actualizada = await OrdenAnalisis.findOneAndUpdate(
    { _id: ordenId, estado: orden.estado },
    { $set: cambios },
    { new: true, runValidators: true }
  );

  if (!actualizada) {
    throw ApiError.conflict('La orden cambió de estado durante la operación');
  }

  const muestra = await Muestra.findById(actualizada.muestra).populate('solicitud', 'cliente');
  const clienteId = muestra?.solicitud?.cliente;
  if (clienteId) {
    await notificarCliente({
      clienteId,
      tipo: `ORDEN_${estadoNuevo}`,
      titulo: estadoNuevo === ESTADO_ORDEN.FINALIZADA ? 'Análisis finalizado' : 'Análisis en proceso',
      mensaje: estadoNuevo === ESTADO_ORDEN.FINALIZADA
        ? 'Un análisis de tu muestra finalizó y está pendiente de validación.'
        : 'El laboratorio inició el análisis de tu muestra.',
      recurso_tipo: 'muestras',
      recurso_id: muestra._id,
      ruta: `/mis-muestras/${muestra._id}`,
    });
  }
  if (estadoNuevo === ESTADO_ORDEN.FINALIZADA) {
    await notificarRoles({
      roles: ['coordinador'],
      tipo: 'ORDEN_LISTA_VALIDACION',
      titulo: 'Orden lista para validar',
      mensaje: 'Un análisis finalizó y requiere validación de resultados.',
      recurso_tipo: 'ordenes',
      recurso_id: actualizada._id,
      ruta: `/ordenes/${actualizada._id}`,
    });
  }

  return actualizada;
}

/**
 * Registra o reemplaza los resultados de una orden EN_PROCESO.
 *
 * @param {{
 *   ordenId: string|import('mongoose').Types.ObjectId,
 *   resultados: Array<{ parámetro: string, valor: number }>,
 * }} params
 * @returns {Promise<import('mongoose').Document>}
 */
async function registrarResultadosOrden({ ordenId, resultados }) {
  if (!ordenId) throw ApiError.badRequest('orden es obligatoria');
  if (!Array.isArray(resultados) || resultados.length === 0) {
    throw ApiError.badRequest('resultados debe ser un arreglo no vacío');
  }

  const orden = await OrdenAnalisis.findById(ordenId);
  if (!orden) throw ApiError.notFound('Orden no encontrada');

  if (orden.estado !== ESTADO_ORDEN.EN_PROCESO) {
    throw ApiError.conflict('Solo se registran resultados en una orden EN_PROCESO');
  }

  const analisis = await Analisis.findById(orden.analisis)
    .select('parametros')
    .lean();
  if (!analisis) throw ApiError.badRequest('El análisis de la orden no existe');

  const permitidos = new Set(
    (analisis.parametros || []).map((id) => String(id))
  );
  if (permitidos.size === 0) {
    throw ApiError.badRequest('El análisis no tiene parámetros configurados');
  }

  const ids = resultados.map((resultado) => {
    if (
      !resultado ||
      resultado.parametro === undefined ||
      resultado.parametro === null
    ) {
      throw ApiError.badRequest('Cada resultado requiere parámetro');
    }
    return String(resultado.parametro);
  });

  if (new Set(ids).size !== ids.length) {
    throw ApiError.badRequest('No se permiten parámetros duplicados');
  }

  for (const id of ids) {
    if (!permitidos.has(id)) {
      throw ApiError.badRequest('El parámetro no pertenece al análisis');
    }
  }

  const normalizados = resultados.map((resultado) => {
    if (
      resultado.valor === undefined ||
      resultado.valor === null ||
      resultado.valor === ''
    ) {
      throw ApiError.badRequest('Cada resultado requiere valor');
    }

    const valor = Number(resultado.valor);
    if (!Number.isFinite(valor)) {
      throw ApiError.badRequest('El valor del resultado debe ser numerico');
    }

    return { parametro: resultado.parametro, valor };
  });

  const actualizada = await OrdenAnalisis.findOneAndUpdate(
    { _id: ordenId, estado: ESTADO_ORDEN.EN_PROCESO },
    { $set: { resultados: normalizados } },
    { new: true, runValidators: true }
  );

  if (!actualizada) {
    throw ApiError.conflict('La orden cambió de estado durante la operación');
  }

  return actualizada;
}

/**
 * Crea la siguiente iteracion de una orden INVALIDADA.
 *
 * @param {{
 *   ordenId: string|import('mongoose').Types.ObjectId,
 *   usuarioId: string|import('mongoose').Types.ObjectId,
 *   observaciones?: string|null,
 * }} params
 * @returns {Promise<import('mongoose').Document>}
 */
async function repetirOrden({ ordenId, usuarioId, observaciones = null }) {
  if (!ordenId) throw ApiError.badRequest('orden es obligatoria');
  if (!usuarioId) throw ApiError.unauthorized();

  const original = await OrdenAnalisis.findById(ordenId);
  if (!original) throw ApiError.notFound('Orden no encontrada');

  if (original.estado !== ESTADO_ORDEN.INVALIDADA) {
    throw ApiError.conflict('Solo se repite una orden INVALIDADA');
  }

  const activa = await OrdenAnalisis.exists({
    orden_anterior: original._id,
    estado: { $ne: ESTADO_ORDEN.INVALIDADA },
  });
  if (activa) {
    throw ApiError.conflict('Ya existe una repetición activa de esta orden');
  }

  return OrdenAnalisis.create({
    muestra: original.muestra,
    analisis: original.analisis,
    usuario: usuarioId,
    orden_anterior: original._id,
    numero_iteracion: (original.numero_iteracion || 1) + 1,
    proceso: original.proceso,
    observaciones: observaciones || `Repeticion de ${original._id}`,
  });
}

/** Popula la orden con sus referencias. */
function poblarOrden(doc) {
  return doc.populate(POPULATE_ORDEN);
}

/** GET /órdenes */
async function listar(query = {}) {
  const { page, limit, skip } = paginacion(query);
  const filtro = {};
  if (query.estado) {
    if (!ESTADO_ORDEN_LISTA.includes(query.estado)) {
      throw ApiError.badRequest('estado inválido');
    }
    filtro.estado = query.estado;
  }
  if (query.muestra) filtro.muestra = query.muestra;
  if (query.analisis) filtro.analisis = query.analisis;
  if (query.usuario) filtro.usuario = query.usuario;

  const [items, total] = await Promise.all([
    OrdenAnalisis.find(filtro)
      .populate(POPULATE_ORDEN)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    OrdenAnalisis.countDocuments(filtro),
  ]);

  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}

/** GET /órdenes/mias — órdenes de las muestras del cliente. */
async function listarMias(clienteId, query = {}) {
  const { page, limit, skip } = paginacion(query);

  const solicitudes = await Solicitud.find({ cliente: clienteId }).select('_id').lean();
  const muestras = await Muestra.find({
    solicitud: { $in: solicitudes.map((solicitud) => solicitud._id) },
  })
    .select('_id')
    .lean();

  const filtro = { muestra: { $in: muestras.map((muestra) => muestra._id) } };
  if (query.estado) {
    if (!ESTADO_ORDEN_LISTA.includes(query.estado)) {
      throw ApiError.badRequest('estado inválido');
    }
    filtro.estado = query.estado;
  }

  const [items, total] = await Promise.all([
    OrdenAnalisis.find(filtro)
      .populate(POPULATE_ORDEN)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    OrdenAnalisis.countDocuments(filtro),
  ]);

  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}

/** GET /órdenes/:id */
async function obtenerPorId(id) {
  const doc = await OrdenAnalisis.findById(id).populate(POPULATE_ORDEN);
  if (!doc) throw ApiError.notFound('Orden no encontrada');
  return doc;
}

export {
  crearOrden,
  avanzarEstadoOrden,
  registrarResultadosOrden,
  repetirOrden,
  poblarOrden,
  listar,
  listarMias,
  obtenerPorId,
};
export default {
  crearOrden,
  avanzarEstadoOrden,
  registrarResultadosOrden,
  repetirOrden,
  poblarOrden,
  listar,
  listarMias,
  obtenerPorId,
};
