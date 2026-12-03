/**
 * Controlador del modulo: notificaciones.
 */
import ApiResponse from '../utils/ApiResponse.js';
import { actorId } from '../utils/actor.js';
import { traducirErrorMongoose } from '../utils/erroresMongoose.js';
import {
  listar as listarNotificaciones,
  resumen as resumenNotificaciones,
  marcarLeida as marcarLeidaService,
  marcarTodas as marcarTodasService,
} from '../services/notificacion.service.js';

/** GET /notificaciones */
async function listar(req, res, next) {
  try {
    const datos = await listarNotificaciones(actorId(req), req.query);
    res.json(new ApiResponse(datos, 'Notificaciones listadas'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'notificacion', femenino: true }));
  }
}

/** GET /notificaciones/resumen */
async function resumen(req, res, next) {
  try {
    const datos = await resumenNotificaciones(actorId(req));
    res.json(new ApiResponse(datos, 'Resumen de notificaciones'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'notificacion', femenino: true }));
  }
}

/** PATCH /notificaciones/:id/leida */
async function marcarLeida(req, res, next) {
  try {
    const doc = await marcarLeidaService(req.params.id, actorId(req));
    res.json(new ApiResponse(doc, 'Notificacion marcada como leida'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'notificacion', femenino: true }));
  }
}

/** PATCH /notificaciones/leer-todas */
async function marcarTodas(req, res, next) {
  try {
    const datos = await marcarTodasService(actorId(req));
    res.json(new ApiResponse(datos, 'Notificaciones marcadas como leidas'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'notificacion', femenino: true }));
  }
}

export { listar, resumen, marcarLeida, marcarTodas };
export default { listar, resumen, marcarLeida, marcarTodas };
