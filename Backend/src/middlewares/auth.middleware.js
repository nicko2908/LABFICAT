/**
 * Middleware: Verifica el JWT de sesión y adjunta el usuario a req.usuario (RF-27).
 *
 * Forma dejada en req:
 *  - req.usuario   = { id, sub, rol }  (id/sub = id del usuario; rol = nombre del rol)
 *  - req.usuarioId = id del usuario    (compatibilidad con los controladores)
 *
 * Los controladores leen el actor con:
 *  (req.usuario && (req.usuario.id || req.usuario.sub)) || req.usuarioId
 * por lo que ambas propiedades se dejan para no tocarlos.
 */
import ApiError from '../utils/ApiError.js';
import Usuario from '../models/seguridad/Usuario.js';
import { verificar } from '../utils/jwt.js';

async function autenticar(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [tipo, token] = header.split(' ');

    if (tipo !== 'Bearer' || !token) {
      throw ApiError.unauthorized('Token no proporcionado');
    }

    let payload;
    try {
      payload = verificar(token);
    } catch {
      throw ApiError.unauthorized('Token inválido o vencido');
    }

    // Confirmar que el usuario sigue existiendo y activo (RNF-01).
    let usuario;
    try {
      usuario = await Usuario.findById(payload.sub).select('rol activo debe_cambiar_contrasena');
    } catch {
      throw ApiError.unauthorized('Token inválido');
    }
    if (!usuario || !usuario.activo) {
      throw ApiError.unauthorized('Usuario no válido o desactivado');
    }

    const id = String(usuario._id);
    req.usuario = { id, sub: id, rol: payload.rol };
    req.usuarioId = id;

    const puedeCompletarCambio =
      req.baseUrl.endsWith('/auth') &&
      (req.path === '/perfil' || req.path === '/contrasena');
    if (usuario.debe_cambiar_contrasena && !puedeCompletarCambio) {
      throw ApiError.forbidden(
        'Debes cambiar la contraseña temporal antes de continuar'
      );
    }

    next();
  } catch (err) {
    next(err);
  }
}

export default autenticar;
export { autenticar };
