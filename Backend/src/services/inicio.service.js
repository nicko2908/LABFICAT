/**
 * Service del modulo: inicio y resumen de una solicitud.
 *
 * Consolida en una sola respuesta lo que el home del cliente necesita:
 * estado actual, siguiente paso, historial y documentos del flujo.
 */
import ApiError from '../utils/ApiError.js';
import {
  ESTADO_SOLICITUD,
  TIPO_CLIENTE,
} from '../config/constants.js';
import { ESTADOS_SOLICITUD_NO_ACTIVA } from '../config/estados.js';
import Solicitud from '../models/servicios/Solicitud.js';
import HistorialEstadoSolicitud from '../models/servicios/HistorialEstadoSolicitud.js';
import Cotizacion from '../models/servicios/Cotizacion.js';
import CuponPago from '../models/servicios/CuponPago.js';
import SoportePago from '../models/servicios/SoportePago.js';
import Muestra from '../models/laboratorio/Muestra.js';
import OrdenAnalisis from '../models/laboratorio/OrdenAnalisis.js';
import Informe from '../models/calidad/Informe.js';
import Encuesta from '../models/calidad/Encuesta.js';
import Cliente from '../models/clientes/Cliente.js';
import { contarNoLeidas } from './notificacion.service.js';

const ESTADOS_CON_ACEPTACION = [
  ESTADO_SOLICITUD.ACEPTADA,
  ESTADO_SOLICITUD.PAGO_PENDIENTE_VERIFICACION,
  ESTADO_SOLICITUD.PAGO_APROBADO,
  ESTADO_SOLICITUD.PAGO_RECHAZADO,
  ESTADO_SOLICITUD.EN_ANALISIS,
  ESTADO_SOLICITUD.INFORME_LISTO,
  ESTADO_SOLICITUD.FINALIZADA,
  ESTADO_SOLICITUD.CERRADA,
];

const ESTADOS_CON_PAGO = [
  ESTADO_SOLICITUD.PAGO_APROBADO,
  ESTADO_SOLICITUD.EN_ANALISIS,
  ESTADO_SOLICITUD.INFORME_LISTO,
  ESTADO_SOLICITUD.FINALIZADA,
  ESTADO_SOLICITUD.CERRADA,
];

const ESTADOS_EN_ANALISIS = [
  ESTADO_SOLICITUD.EN_ANALISIS,
  ESTADO_SOLICITUD.INFORME_LISTO,
  ESTADO_SOLICITUD.FINALIZADA,
  ESTADO_SOLICITUD.CERRADA,
];

const ESTADOS_FINALES = [
  ESTADO_SOLICITUD.FINALIZADA,
  ESTADO_SOLICITUD.CERRADA,
];

function fechaDeHistorial(historial, estado) {
  const item = [...historial].reverse().find((entry) => entry.estado === estado);
  return item?.fecha_hora || null;
}

function construirPasos({
  solicitud,
  historial,
  cotizacion,
  cupon,
  soporte,
  muestras,
  ordenes,
  informes,
  encuesta,
}) {
  const esInterno =
    solicitud.cliente?.tipo_cliente === TIPO_CLIENTE.INTERNO ||
    Number(cotizacion?.valor_total) === 0;

  const pasos = [
    {
      clave: 'registrada',
      titulo: 'Solicitud registrada',
      completado: true,
      fecha: solicitud.createdAt,
      detalle: solicitud.codigo_solicitud,
    },
    {
      clave: 'cotizacion',
      titulo: 'Cotizacion generada',
      completado: Boolean(cotizacion),
      fecha: cotizacion?.createdAt || null,
      detalle: cotizacion
        ? `${cotizacion.codigo_cotizacion || ''}V${cotizacion.version}`
        : null,
    },
    {
      clave: 'aceptacion',
      titulo: 'Cotizacion aceptada',
      completado: ESTADOS_CON_ACEPTACION.includes(solicitud.estado),
      fecha:
        fechaDeHistorial(historial, ESTADO_SOLICITUD.ACEPTADA) ||
        cotizacion?.updatedAt ||
        null,
      detalle: null,
    },
    {
      clave: 'pago',
      titulo: 'Pago aprobado',
      completado: ESTADOS_CON_PAGO.includes(solicitud.estado),
      no_aplica: esInterno,
      fecha:
        fechaDeHistorial(historial, ESTADO_SOLICITUD.PAGO_APROBADO) ||
        soporte?.fecha_validacion ||
        null,
      detalle: esInterno
        ? 'Cliente interno: no requiere pago'
        : cupon?.codigo_cupon || null,
    },
    {
      clave: 'muestra',
      titulo: 'Muestra recibida',
      completado: muestras.length > 0,
      fecha: muestras[0]?.fecha_recepcion || null,
      detalle: muestras.map((muestra) => muestra.codigo_muestra).join(', ') || null,
    },
    {
      clave: 'analisis',
      titulo: 'Analisis en laboratorio',
      completado:
        ESTADOS_EN_ANALISIS.includes(solicitud.estado) &&
        ordenes.length > 0 &&
        ordenes.every((orden) => orden.estado === 'FINALIZADA'),
      fecha:
        muestras[0]?.fecha_recepcion ||
        fechaDeHistorial(historial, ESTADO_SOLICITUD.EN_ANALISIS) ||
        null,
      detalle:
        ordenes.length > 0
          ? `${ordenes.filter((orden) => orden.estado === 'FINALIZADA').length}/${ordenes.length} ordenes finalizadas`
          : null,
    },
    {
      clave: 'informe',
      titulo: 'Informe disponible',
      completado: informes.length > 0,
      fecha: informes[0]?.fecha_generacion || null,
      detalle: informes.length > 0 ? `${informes.length} informe(s)` : null,
    },
    {
      clave: 'encuesta',
      titulo: 'Encuesta respondida',
      completado: Boolean(encuesta),
      fecha: encuesta?.fecha_respuesta || null,
      detalle: null,
    },
    {
      clave: 'finalizada',
      titulo: 'Solicitud finalizada',
      completado: ESTADOS_FINALES.includes(solicitud.estado),
      fecha: solicitud.fecha_cierre || null,
      detalle: null,
    },
  ];

  let actualMarcado = false;
  for (const paso of pasos) {
    if (paso.no_aplica) {
      paso.estado = 'no_aplica';
      continue;
    }
    if (paso.completado) {
      paso.estado = 'completado';
      continue;
    }
    if (!actualMarcado) {
      paso.estado = 'actual';
      actualMarcado = true;
    } else {
      paso.estado = 'pendiente';
    }
  }

  const siguiente = pasos.find((paso) => paso.estado === 'actual');

  return {
    pasos,
    siguiente_paso: siguiente?.titulo || 'Solicitud finalizada',
    es_interno: esInterno,
  };
}

/**
 * GET /solicitudes/:id/resumen
 */
async function resumenSolicitud(solicitudId) {
  const solicitud = await Solicitud.findById(solicitudId)
    .populate('cliente', 'tipo_cliente telefono razon_social nit usuario')
    .populate('analisis', 'nombre codigo')
    .lean();

  if (!solicitud) throw ApiError.notFound('Solicitud no encontrada');

  const [historial, cotizaciones, muestras] = await Promise.all([
    HistorialEstadoSolicitud.find({ solicitud: solicitudId })
      .populate('usuario', 'nombres apellidos correo')
      .sort({ fecha_hora: 1 })
      .lean(),
    Cotizacion.find({ solicitud: solicitudId }).sort({ version: -1 }).lean(),
    Muestra.find({ solicitud: solicitudId })
      .populate('tipo_muestra', 'nombre estado_fisico')
      .sort({ createdAt: 1 })
      .lean(),
  ]);

  const cotizacion = cotizaciones[0] || null;
  const cupon = cotizacion
    ? await CuponPago.findOne({ cotizacion: cotizacion._id }).lean()
    : null;
  const soporte = cupon
    ? await SoportePago.findOne({ cupon: cupon._id }).lean()
    : null;

  const muestrasIds = muestras.map((muestra) => muestra._id);
  const [ordenes, informes, encuesta] = await Promise.all([
    OrdenAnalisis.find({ muestra: { $in: muestrasIds } })
      .populate('analisis', 'nombre codigo')
      .lean(),
    Informe.find({ muestra: { $in: muestrasIds } }).lean(),
    Encuesta.findOne({ solicitud: solicitudId }).lean(),
  ]);

  const { pasos, siguiente_paso, es_interno } = construirPasos({
    solicitud,
    historial,
    cotizacion,
    cupon,
    soporte,
    muestras,
    ordenes,
    informes,
    encuesta,
  });

  return {
    solicitud: {
      ...solicitud,
      pasos,
      siguiente_paso,
      es_interno,
    },
    historial,
    documentos: {
      cotizacion,
      cupon,
      pago: soporte,
      muestras,
      ordenes,
      informes,
      encuesta,
    },
  };
}

/**
 * GET /inicio
 */
async function inicio(usuarioId, rol) {
  if (!usuarioId) throw ApiError.unauthorized();

  const noLeidas = await contarNoLeidas(usuarioId);

  if (rol !== 'cliente') {
    return {
      rol,
      notificaciones_no_leidas: noLeidas,
      solicitud: null,
      historial: [],
      documentos: {},
    };
  }

  const cliente = await Cliente.findOne({ usuario: usuarioId }).select('_id').lean();
  if (!cliente) {
    return {
      rol,
      notificaciones_no_leidas: noLeidas,
      solicitud: null,
      historial: [],
      documentos: {},
    };
  }

  const activa = await Solicitud.findOne({
    cliente: cliente._id,
    estado: { $nin: ESTADOS_SOLICITUD_NO_ACTIVA },
  })
    .sort({ createdAt: -1 })
    .select('_id')
    .lean();

  if (!activa) {
    return {
      rol,
      notificaciones_no_leidas: noLeidas,
      solicitud: null,
      historial: [],
      documentos: {},
    };
  }

  const resumen = await resumenSolicitud(activa._id);
  return {
    rol,
    notificaciones_no_leidas: noLeidas,
    ...resumen,
  };
}

export { resumenSolicitud, inicio, construirPasos };
export default { resumenSolicitud, inicio, construirPasos };
