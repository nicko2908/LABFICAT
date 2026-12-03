/**
 * Middleware: Restringe el acceso segun rol/permisos (RNF-01).
 * Expone permitir(...roles), que se usa DESPUES de auth.middleware
 * (cuando req.usuario.rol ya esta disponible).
 *
 * El rol `administrador` hereda automaticamente los permisos de coordinador:
 * si una ruta permite `coordinador`, tambien permite `administrador`.
 */
import ApiError from '../utils/ApiError.js';
import { ROLES } from '../config/constants.js';

/**
 * @param {...string} roles Roles autorizados.
 * @returns {import('express').RequestHandler}
 */
function permitir(...roles) {
  const efectivos = roles.includes(ROLES.COORDINADOR)
    ? [...roles, ROLES.ADMINISTRADOR]
    : roles;

  return (req, res, next) => {
    const rol = req.usuario && req.usuario.rol;
    if (!rol) return next(ApiError.unauthorized());
    if (!efectivos.includes(rol)) {
      return next(ApiError.forbidden('No tiene permisos para esta accion'));
    }
    next();
  };
}

export { permitir };
export default { permitir };
