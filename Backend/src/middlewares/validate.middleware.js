/**
 * Middleware: ejecuta el validator del modulo y responde 400 si hay errores.
 *
 * Uso:
 *   router.post('/', validar(solicitudValidator.crear), ctrl.crear);
 *
 * El validator recibe (body, req) y devuelve un arreglo de detalles:
 *   [{ campo: 'correo', mensaje: 'no es un correo electronico valido' }]
 *
 * El error se entrega al manejador central para conservar la forma
 * { ok: false, mensaje, detalles }.
 */
import ApiError from '../utils/ApiError.js';

/**
 * @param {(body: object, req: import('express').Request) => Array<{campo: string, mensaje: string}>} esquema
 * @returns {import('express').RequestHandler}
 */
function validar(esquema) {
  if (typeof esquema !== 'function') {
    throw new TypeError('[validate] El esquema debe ser una funcion');
  }

  return (req, res, next) => {
    const detalles = esquema(req.body || {}, req);

    if (Array.isArray(detalles) && detalles.length > 0) {
      return next(ApiError.badRequest('Datos invalidos', detalles));
    }

    return next();
  };
}

export { validar };
export default validar;
