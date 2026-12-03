/**
 * Controlador del modulo: inicio.
 */
import ApiResponse from '../utils/ApiResponse.js';
import { actorId } from '../utils/actor.js';
import { traducirErrorMongoose } from '../utils/erroresMongoose.js';
import { inicio as obtenerInicio } from '../services/inicio.service.js';

/** GET /inicio */
async function inicio(req, res, next) {
  try {
    const datos = await obtenerInicio(actorId(req), req.usuario?.rol || null);
    res.json(new ApiResponse(datos, 'Inicio obtenido'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'inicio' }));
  }
}

export { inicio };
export default { inicio };
