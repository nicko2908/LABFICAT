/**
 * Controlador del modulo: usuarios (capa C de MVC).
 *
 * Solo traduce HTTP -> service -> respuesta. La logica vive en
 * services/usuario.service.js.
 */
import ApiResponse from '../utils/ApiResponse.js';
import { actorId } from '../utils/actor.js';
import { traducirErrorMongoose } from '../utils/erroresMongoose.js';
import {
  listar as listarUsuarios,
  obtenerPorId as obtenerUsuario,
  crear as crearUsuario,
  actualizar as actualizarUsuario,
  cambiarEstado as cambiarEstadoUsuario,
  cambiarRol as cambiarRolUsuario,
  resetContrasena as resetContrasenaUsuario,
} from '../services/usuario.service.js';

/** GET /usuarios */
async function listar(req, res, next) {
  try {
    const datos = await listarUsuarios(req.query);
    res.json(new ApiResponse(datos, 'Usuarios listados'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'usuario' }));
  }
}

/** GET /usuarios/:id */
async function obtenerPorId(req, res, next) {
  try {
    const usuario = await obtenerUsuario(req.params.id);
    res.json(new ApiResponse(usuario, 'Usuario obtenido'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'usuario' }));
  }
}

/** POST /usuarios */
async function crear(req, res, next) {
  try {
    const datos = await crearUsuario(req.body || {});
    res.status(201).json(new ApiResponse(datos, 'Usuario creado'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'usuario' }));
  }
}

/** PATCH /usuarios/:id */
async function actualizar(req, res, next) {
  try {
    const usuario = await actualizarUsuario(req.params.id, req.body || {});
    res.json(new ApiResponse(usuario, 'Usuario actualizado'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'usuario' }));
  }
}

/** PATCH /usuarios/:id/estado */
async function cambiarEstado(req, res, next) {
  try {
    const usuario = await cambiarEstadoUsuario(
      req.params.id,
      req.body || {},
      actorId(req)
    );
    res.json(
      new ApiResponse(
        usuario,
        usuario.activo ? 'Usuario activado' : 'Usuario desactivado'
      )
    );
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'usuario' }));
  }
}

/** PATCH /usuarios/:id/rol */
async function cambiarRol(req, res, next) {
  try {
    const usuario = await cambiarRolUsuario(
      req.params.id,
      req.body || {},
      actorId(req)
    );
    res.json(new ApiResponse(usuario, 'Rol actualizado'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'usuario' }));
  }
}

/** PATCH /usuarios/:id/contrasena */
async function resetContrasena(req, res, next) {
  try {
    const datos = await resetContrasenaUsuario(req.params.id, req.body || {});
    res.json(new ApiResponse(datos, 'Contrasena temporal asignada'));
  } catch (err) {
    next(traducirErrorMongoose(err, { entidad: 'usuario' }));
  }
}

export {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  cambiarEstado,
  cambiarRol,
  resetContrasena,
};
export default {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  cambiarEstado,
  cambiarRol,
  resetContrasena,
};
