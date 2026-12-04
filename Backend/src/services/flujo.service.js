/**
 * Service: flujo (orquestador de transiciones de negocio).
 *
 * Centraliza las operaciones que tocan mas de una coleccion para que se
 * ejecuten dentro de una transaccion de MongoDB.
 */
import mongoose from 'mongoose';

import ApiError from '../utils/ApiError.js';
import {
  ESTADO_SOLICITUD,
  ESTADO_SOLICITUD_LISTA,
} from '../config/constants.js';
import { puedeTransicionarSolicitud } from '../config/estados.js';
import Solicitud from '../models/servicios/Solicitud.js';
import HistorialEstadoSolicitud from '../models/servicios/HistorialEstadoSolicitud.js';
import { notificarCliente } from './notificacion.service.js';

const OPCIONES_POR_DEFECTO = {
  readConcern: { level: 'snapshot' },
  writeConcern: { w: 'majority' },
};

const MENSAJES_ESTADO_CLIENTE = {
  [ESTADO_SOLICITUD.ACEPTADA]: ['Cotización aceptada', 'Tu solicitud continúa al proceso de recepción.'],
  [ESTADO_SOLICITUD.DESISTIDA]: ['Solicitud desistida', 'Tu solicitud fue desistida. Consulta el motivo en el detalle.'],
  [ESTADO_SOLICITUD.PAGO_PENDIENTE_VERIFICACION]: ['Pago en revisión', 'Tu pago fue reportado y está pendiente de verificación.'],
  [ESTADO_SOLICITUD.PAGO_APROBADO]: ['Pago aprobado', 'Tu pago fue aprobado. Ya puedes coordinar la entrega de la muestra.'],
  [ESTADO_SOLICITUD.PAGO_RECHAZADO]: ['Pago rechazado', 'Tu pago fue rechazado. Revisa el detalle para reenviar la información.'],
  [ESTADO_SOLICITUD.INFORME_LISTO]: ['Informe listo', 'Tus resultados están listos para generar o enviar el informe.'],
  [ESTADO_SOLICITUD.FINALIZADA]: ['Solicitud finalizada', 'Todos los informes de tu solicitud fueron enviados.'],
  [ESTADO_SOLICITUD.CERRADA]: ['Solicitud cerrada', 'Tu solicitud fue cerrada.'],
};

/**
 * Ejecuta un callback dentro de una transaccion de MongoDB.
 *
 * - Si el callback termina bien, hace commit de todos los cambios.
 * - Si lanza un error, hace abort y no deja cambios parciales.
 * - La sesión se pasa al callback para que todas las operaciones la usen.
 *
 * Uso:
 *   await conTransaccion(async (session) => {
 *     await Modelo.create([doc], { session });
 *     await OtroModelo.updateOne(filtro, cambio, { session });
 *   });
 *
 * @param {(session: import('mongoose').ClientSession | null) => Promise<T>} fn
 * @param {object} [opciones] Opciones adicionales de withTransaction.
 * @returns {Promise<T>}
 * @template T
 */
async function conTransaccion(fn, opciones = {}) {
  // MONGO_TRANSACTIONS=false solo para instalaciones standalone sin soporte de
  // transacciones. En Atlas o replica set debe quedar en true para no perder
  // atomicidad en los flujos que tocan varios documentos.
  const usarTransaccion = process.env.MONGO_TRANSACTIONS !== 'false';

  if (!usarTransaccion) {
    return fn(null);
  }

  const session = await mongoose.startSession();

  try {
    let resultado;
    await session.withTransaction(
      async () => {
        resultado = await fn(session);
      },
      { ...OPCIONES_POR_DEFECTO, ...opciones }
    );
    return resultado;
  } finally {
    await session.endSession();
  }
}

/**
 * Cambia el estado de una solicitud validando la transición y registrando
 * el historial dentro de la misma transaccion.
 *
 * Si no se recibe una sesión, abre una transaccion propia. Si se recibe,
 * se une a la transaccion del llamador (recomendado para flujos que tocan
 * varios documentos).
 *
 * @param {string|import('mongoose').Types.ObjectId} solicitudId
 * @param {string} estadoNuevo
 * @param {{
 *   session?: import('mongoose').ClientSession,
 *   usuario?: string|import('mongoose').Types.ObjectId|null,
 *   observación?: string|null,
 *   motivoDesistimiento?: string|null,
 * }} [opciones]
 * @returns {Promise<import('mongoose').Document>}
 */
async function transicionarSolicitud(solicitudId, estadoNuevo, opciones = {}) {
  const {
    session,
    usuario = null,
    observacion = null,
    motivoDesistimiento = null,
  } = opciones;

  // Comodidad: si el llamador no abrio una transaccion, la abrimos aquí.
  // Si session es null explícitamente, significa que transacciones están deshabilitadas (MONGO_TRANSACTIONS=false).
  if (session === undefined) {
    return conTransaccion((nuevaSession) =>
      transicionarSolicitud(solicitudId, estadoNuevo, {
        ...opciones,
        session: nuevaSession,
      })
    );
  }

  if (!ESTADO_SOLICITUD_LISTA.includes(estadoNuevo)) {
    throw ApiError.badRequest('Estado de solicitud inválido');
  }

  let actual;
  try {
    actual = await Solicitud.findById(solicitudId).session(session);
  } catch (err) {
    if (err && err.name === 'CastError') {
      throw ApiError.badRequest('Identificador de solicitud inválido');
    }
    throw err;
  }

  if (!actual) throw ApiError.notFound('Solicitud no encontrada');

  // Idempotencia: repetir la misma transición no duplica el historial.
  if (actual.estado === estadoNuevo) return actual;

  if (!puedeTransicionarSolicitud(actual.estado, estadoNuevo)) {
    throw ApiError.conflict(
      `Transicion invalida de solicitud: "${actual.estado}" -> "${estadoNuevo}"`
    );
  }

  const cambios = { estado: estadoNuevo };

  if (estadoNuevo === ESTADO_SOLICITUD.DESISTIDA) {
    cambios.motivo_desistimiento = motivoDesistimiento
      ? String(motivoDesistimiento).trim()
      : null;
    cambios.fecha_cierre = new Date();
  }

  if (
    estadoNuevo === ESTADO_SOLICITUD.FINALIZADA ||
    estadoNuevo === ESTADO_SOLICITUD.CERRADA
  ) {
    cambios.fecha_cierre = actual.fecha_cierre || new Date();
  }

  // Actualización condicional: evita que dos requests concurrentes
  // transicionen la misma solicitud desde el mismo estado.
  const actualizada = await Solicitud.findOneAndUpdate(
    { _id: solicitudId, estado: actual.estado },
    { $set: cambios },
    { new: true, runValidators: true, session }
  );

  if (!actualizada) {
    throw ApiError.conflict('La solicitud cambió de estado durante la operación');
  }

  await HistorialEstadoSolicitud.create(
    [
      {
        solicitud: solicitudId,
        estado: estadoNuevo,
        usuario,
        observacion: observacion ? String(observacion).trim() : null,
      },
    ],
    { session }
  );

  const mensaje = MENSAJES_ESTADO_CLIENTE[estadoNuevo];
  if (mensaje) {
    await notificarCliente({
      clienteId: actualizada.cliente,
      tipo: `SOLICITUD_${estadoNuevo.toUpperCase().replaceAll(' ', '_')}`,
      titulo: mensaje[0],
      mensaje: motivoDesistimiento && estadoNuevo === ESTADO_SOLICITUD.DESISTIDA
        ? `${mensaje[1]} Motivo: ${String(motivoDesistimiento).trim()}.`
        : mensaje[1],
      recurso_tipo: 'solicitudes',
      recurso_id: actualizada._id,
      ruta: `/mis-solicitudes/${actualizada._id}`,
    });
  }

  return actualizada;
}

export { conTransaccion, transicionarSolicitud };
export default { conTransaccion, transicionarSolicitud };
