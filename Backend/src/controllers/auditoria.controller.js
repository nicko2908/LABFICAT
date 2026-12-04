/**
 * Controlador del módulo: auditoría (capa C de MVC).
 *
 * Solo traduce HTTP -> service -> respuesta. La logica vive en
 * services/auditoría.service.js.
 */
import ApiResponse from '../utils/ApiResponse.js';
import { traducirErrorMongoose } from '../utils/erroresMongoose.js';
import {
  listar as listarAuditoria,
  obtenerPorId as obtenerRegistro,
  registrar as registrarAccion,
  solicitarRecuperacion as solicitarToken,
  consumirRecuperacion as consumirToken,
} from '../services/auditoria.service.js';

/** GET /auditoría */
async function listar(req, res, next) {
  try {
    const datos = await listarAuditoria(req.query);
    res.json(new ApiResponse(datos, 'Auditoría listada'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'registro' }));
  }
}

/** GET /auditoría/:id */
async function obtenerPorId(req, res, next) {
  try {
    const doc = await obtenerRegistro(req.params.id);
    res.json(new ApiResponse(doc, 'Registro obtenido'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'registro' }));
  }
}

/** POST /auditoría */
async function registrar(req, res, next) {
  try {
    const doc = await registrarAccion(req.body || {}, req.ip);
    res.status(201).json(new ApiResponse(doc, 'Acción registrada'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'registro' }));
  }
}

/** POST /auditoría/recuperación/solicitar — RF-27. */
async function solicitarRecuperacion(req, res, next) {
  try {
    await solicitarToken(req.body?.correo);
    res
      .status(202)
      .json(
        new ApiResponse(
          null,
          'Si el correo existe, se envíaron instrucciones de recuperación'
        )
      );
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'token' }));
  }
}

/** POST /auditoría/recuperación/consumir — RF-27. */
async function consumirRecuperacion(req, res, next) {
  try {
    await consumirToken(req.body || {});
    res.json(new ApiResponse(null, 'Contraseña restablecida'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'token' }));
  }
}

export { listar, obtenerPorId, registrar, solicitarRecuperacion, consumirRecuperacion };
export default { listar, obtenerPorId, registrar, solicitarRecuperacion, consumirRecuperacion };
