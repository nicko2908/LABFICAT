import ApiResponse from '../utils/ApiResponse.js';
import { actorId } from '../utils/actor.js';
import * as notificaciones from '../services/notificacion.service.js';

async function listarMias(req, res, next) {
  try {
    res.json(new ApiResponse(await notificaciones.listarMias(actorId(req), req.query)));
  } catch (error) { next(error); }
}

async function obtenerResumen(req, res, next) {
  try {
    res.json(new ApiResponse(await notificaciones.resumen(actorId(req))));
  } catch (error) { next(error); }
}

async function marcarLeida(req, res, next) {
  try {
    res.json(new ApiResponse(await notificaciones.marcarLeida({
      id: req.params.id, usuarioId: actorId(req),
    })));
  } catch (error) { next(error); }
}

async function marcarTodasLeidas(req, res, next) {
  try {
    res.json(new ApiResponse(await notificaciones.marcarTodasLeidas(actorId(req))));
  } catch (error) { next(error); }
}

export default { listarMias, obtenerResumen, marcarLeida, marcarTodasLeidas };
