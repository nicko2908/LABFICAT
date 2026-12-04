/**
 * Util: autorización por propietario.
 *
 * Reglas:
 *  - El coordinador puede acceder a cualquier recurso.
 *  - El cliente solo accede a los recursos de su propio perfil Cliente.
 *  - Cualquier otro rol recibe 403.
 */
import ApiError from './ApiError.js';
import { ROLES } from '../config/constants.js';
import Cliente from '../models/clientes/Cliente.js';
import Solicitud from '../models/servicios/Solicitud.js';
import Cotizacion from '../models/servicios/Cotizacion.js';
import CuponPago from '../models/servicios/CuponPago.js';
import Muestra from '../models/laboratorio/Muestra.js';
import Informe from '../models/calidad/Informe.js';
import Encuesta from '../models/calidad/Encuesta.js';

function esCoordinador(usuario) {
  return Boolean(usuario && usuario.rol === ROLES.COORDINADOR);
}

function esPersonalLaboratorio(usuario) {
  return Boolean(
    usuario &&
      (usuario.rol === ROLES.COORDINADOR || usuario.rol === ROLES.ANALISTA)
  );
}

function idDe(valor) {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'string') return valor;
  if (valor._id) return String(valor._id);
  return String(valor);
}

/**
 * Devuelve el perfil Cliente del usuario autenticado.
 * @param {string} usuarioId
 * @param {{ session?: import('mongoose').ClientSession }} [opciones]
 * @returns {Promise<import('mongoose').Document>}
 */
async function obtenerClienteDelUsuario(usuarioId, { session } = {}) {
  if (!usuarioId) throw ApiError.unauthorized();

  let query = Cliente.findOne({ usuario: usuarioId });
  if (session) query = query.session(session);

  let cliente;
  try {
    cliente = await query;
  } catch (err) {
    if (err && err.name === 'CastError') {
      throw ApiError.unauthorized('Sesión inválida');
    }
    throw err;
  }

  if (!cliente) {
    throw ApiError.forbidden('El usuario no tiene perfil de cliente');
  }

  return cliente;
}

/**
 * Verifica que el usuario pueda acceder a una solicitud.
 * @param {import('mongoose').Document|object} solicitud
 * @param {{ id?: string, sub?: string, rol?: string }} usuario
 * @param {{ session?: import('mongoose').ClientSession }} [opciones]
 * @returns {Promise<{ esCoordinador: boolean, cliente: import('mongoose').Document|null }>}
 */
async function verificarPropietarioSolicitud(solicitud, usuario, { session } = {}) {
  if (!usuario) throw ApiError.unauthorized();

  if (esCoordinador(usuario)) {
    return { esCoordinador: true, cliente: null };
  }

  if (usuario.rol !== ROLES.CLIENTE) {
    throw ApiError.forbidden('No tiene permisos para esta acción');
  }

  const cliente = await obtenerClienteDelUsuario(
    usuario.id || usuario.sub,
    { session }
  );

  if (idDe(solicitud.cliente) !== String(cliente._id)) {
    throw ApiError.forbidden('No tiene acceso a esta solicitud');
  }

  return { esCoordinador: false, cliente };
}

/**
 * Verifica que el usuario pueda acceder a una cotización a traves de su solicitud.
 * @param {import('mongoose').Document|object} cotización
 * @param {{ id?: string, sub?: string, rol?: string }} usuario
 * @param {{ session?: import('mongoose').ClientSession }} [opciones]
 * @returns {Promise<{ esCoordinador: boolean, cliente: import('mongoose').Document|null }>}
 */
async function verificarPropietarioCotizacion(cotizacion, usuario, { session } = {}) {
  if (!usuario) throw ApiError.unauthorized();
  if (esCoordinador(usuario)) {
    return { esCoordinador: true, cliente: null };
  }

  const solicitudId = idDe(cotizacion.solicitud);
  let query = Solicitud.findById(solicitudId);
  if (session) query = query.session(session);
  const solicitud = await query;

  if (!solicitud) throw ApiError.notFound('Solicitud no encontrada');

  return verificarPropietarioSolicitud(solicitud, usuario, { session });
}

/**
 * Verifica el acceso a una muestra a traves de su solicitud.
 * El coordinador y el analista pueden acceder a cualquier muestra.
 * @param {import('mongoose').Document|object} muestra
 * @param {{ id?: string, sub?: string, rol?: string }} usuario
 * @param {{ session?: import('mongoose').ClientSession }} [opciones]
 * @returns {Promise<{ esPersonal: boolean, cliente: import('mongoose').Document|null }>}
 */
async function verificarPropietarioMuestra(muestra, usuario, { session } = {}) {
  if (!usuario) throw ApiError.unauthorized();
  if (esPersonalLaboratorio(usuario)) {
    return { esPersonal: true, cliente: null };
  }

  if (usuario.rol !== ROLES.CLIENTE) {
    throw ApiError.forbidden('No tiene permisos para esta acción');
  }

  const solicitudId = idDe(muestra.solicitud);
  let query = Solicitud.findById(solicitudId);
  if (session) query = query.session(session);
  const solicitud = await query;

  if (!solicitud) throw ApiError.notFound('Solicitud no encontrada');

  const acceso = await verificarPropietarioSolicitud(solicitud, usuario, {
    session,
  });
  return { esPersonal: false, cliente: acceso.cliente };
}

/**
 * Verifica el acceso a una orden a traves de su muestra.
 * El coordinador y el analista pueden acceder a cualquier orden.
 * @param {import('mongoose').Document|object} orden
 * @param {{ id?: string, sub?: string, rol?: string }} usuario
 * @param {{ session?: import('mongoose').ClientSession }} [opciones]
 * @returns {Promise<{ esPersonal: boolean, cliente: import('mongoose').Document|null }>}
 */
async function verificarPropietarioOrden(orden, usuario, { session } = {}) {
  if (!usuario) throw ApiError.unauthorized();
  if (esPersonalLaboratorio(usuario)) {
    return { esPersonal: true, cliente: null };
  }

  const muestraId = idDe(orden.muestra);
  let query = Muestra.findById(muestraId);
  if (session) query = query.session(session);
  const muestra = await query;

  if (!muestra) throw ApiError.notFound('Muestra no encontrada');

  return verificarPropietarioMuestra(muestra, usuario, { session });
}

/**
 * Verifica el acceso a un informe a traves de su muestra.
 * @param {import('mongoose').Document|object} informe
 * @param {{ id?: string, sub?: string, rol?: string }} usuario
 * @param {{ session?: import('mongoose').ClientSession }} [opciones]
 * @returns {Promise<{ esPersonal: boolean, cliente: import('mongoose').Document|null }>}
 */
async function verificarPropietarioInforme(informe, usuario, { session } = {}) {
  if (!usuario) throw ApiError.unauthorized();
  if (esPersonalLaboratorio(usuario)) {
    return { esPersonal: true, cliente: null };
  }

  const muestraId = idDe(informe.muestra);
  let query = Muestra.findById(muestraId);
  if (session) query = query.session(session);
  const muestra = await query;

  if (!muestra) throw ApiError.notFound('Muestra no encontrada');

  return verificarPropietarioMuestra(muestra, usuario, { session });
}

/**
 * Verifica el acceso a una reclamación a traves de su solicitud.
 * @param {import('mongoose').Document|object} reclamación
 * @param {{ id?: string, sub?: string, rol?: string }} usuario
 * @param {{ session?: import('mongoose').ClientSession }} [opciones]
 * @returns {Promise<{ esCoordinador: boolean, cliente: import('mongoose').Document|null }>}
 */
async function verificarPropietarioReclamacion(reclamacion, usuario, { session } = {}) {
  if (!usuario) throw ApiError.unauthorized();
  if (esCoordinador(usuario)) {
    return { esCoordinador: true, cliente: null };
  }

  const solicitudId = idDe(reclamacion.solicitud);
  let query = Solicitud.findById(solicitudId);
  if (session) query = query.session(session);
  const solicitud = await query;

  if (!solicitud) throw ApiError.notFound('Solicitud no encontrada');

  return verificarPropietarioSolicitud(solicitud, usuario, { session });
}

/**
 * Verifica el acceso a una encuesta a traves de su solicitud.
 * La solicitud viene denormalizada; se deriva desde el informe para datos
 * creados antes de esa referencia.
 * @param {import('mongoose').Document|object} encuesta
 * @param {{ id?: string, sub?: string, rol?: string }} usuario
 * @param {{ session?: import('mongoose').ClientSession }} [opciones]
 * @returns {Promise<{ esCoordinador: boolean, cliente: import('mongoose').Document|null }>}
 */
async function verificarPropietarioEncuesta(encuesta, usuario, { session } = {}) {
  if (!usuario) throw ApiError.unauthorized();
  if (esCoordinador(usuario)) {
    return { esCoordinador: true, cliente: null };
  }

  let solicitudId = idDe(encuesta?.solicitud);

  if (!solicitudId && encuesta?.informe) {
    let informeQuery = Informe.findById(idDe(encuesta.informe)).select('muestra');
    if (session) informeQuery = informeQuery.session(session);
    const informe = await informeQuery;

    let muestraQuery = Muestra.findById(idDe(informe?.muestra)).select('solicitud');
    if (session) muestraQuery = muestraQuery.session(session);
    const muestra = await muestraQuery;
    solicitudId = idDe(muestra?.solicitud);
  }

  if (!solicitudId) throw ApiError.notFound('Solicitud no encontrada');

  let query = Solicitud.findById(solicitudId);
  if (session) query = query.session(session);
  const solicitud = await query;

  if (!solicitud) throw ApiError.notFound('Solicitud no encontrada');

  return verificarPropietarioSolicitud(solicitud, usuario, { session });
}

/**
 * Verifica el acceso a un cupón a traves de su cotización.
 * @param {import('mongoose').Document|object} cupón
 * @param {{ id?: string, sub?: string, rol?: string }} usuario
 * @param {{ session?: import('mongoose').ClientSession }} [opciones]
 * @returns {Promise<{ esCoordinador: boolean, cliente: import('mongoose').Document|null }>}
 */
async function verificarPropietarioCupon(cupon, usuario, { session } = {}) {
  if (!usuario) throw ApiError.unauthorized();
  if (esCoordinador(usuario)) {
    return { esCoordinador: true, cliente: null };
  }

  const cotizacionId = idDe(cupon.cotizacion);
  let query = Cotizacion.findById(cotizacionId);
  if (session) query = query.session(session);
  const cotizacion = await query;

  if (!cotizacion) throw ApiError.notFound('Cotización no encontrada');

  return verificarPropietarioCotizacion(cotizacion, usuario, { session });
}

/**
 * Verifica el acceso a un soporte de pago a traves de su cupón.
 * @param {import('mongoose').Document|object} soporte
 * @param {{ id?: string, sub?: string, rol?: string }} usuario
 * @param {{ session?: import('mongoose').ClientSession }} [opciones]
 * @returns {Promise<{ esCoordinador: boolean, cliente: import('mongoose').Document|null }>}
 */
async function verificarPropietarioSoportePago(soporte, usuario, { session } = {}) {
  if (!usuario) throw ApiError.unauthorized();
  if (esCoordinador(usuario)) {
    return { esCoordinador: true, cliente: null };
  }

  const cuponId = idDe(soporte.cupon);
  let query = CuponPago.findById(cuponId);
  if (session) query = query.session(session);
  const cupon = await query;

  if (!cupon) throw ApiError.notFound('Cupón no encontrado');

  return verificarPropietarioCupon(cupon, usuario, { session });
}

export {
  esCoordinador,
  esPersonalLaboratorio,
  idDe,
  obtenerClienteDelUsuario,
  verificarPropietarioSolicitud,
  verificarPropietarioCotizacion,
  verificarPropietarioCupon,
  verificarPropietarioSoportePago,
  verificarPropietarioMuestra,
  verificarPropietarioOrden,
  verificarPropietarioInforme,
  verificarPropietarioEncuesta,
  verificarPropietarioReclamacion,
};

export default {
  esCoordinador,
  esPersonalLaboratorio,
  idDe,
  obtenerClienteDelUsuario,
  verificarPropietarioSolicitud,
  verificarPropietarioCotizacion,
  verificarPropietarioCupon,
  verificarPropietarioSoportePago,
  verificarPropietarioMuestra,
  verificarPropietarioOrden,
  verificarPropietarioInforme,
  verificarPropietarioEncuesta,
  verificarPropietarioReclamacion,
};
