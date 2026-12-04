import ApiResponse from '../utils/ApiResponse.js';
import { actorId } from '../utils/actor.js';
import { traducirErrorMongoose } from '../utils/erroresMongoose.js';
import { crearCoordinador as crearCuentaCoordinador } from '../services/auth.service.js';

/** POST /usuarios/coordinadores */
async function crearCoordinador(req, res, next) {
  try {
    const usuario = await crearCuentaCoordinador(req.body || {}, actorId(req));
    res.status(201).json(new ApiResponse(usuario, 'Cuenta de coordinador creada'));
  } catch (error) {
    next(traducirErrorMongoose(error, { entidad: 'usuario' }));
  }
}

export { crearCoordinador };
export default { crearCoordinador };
