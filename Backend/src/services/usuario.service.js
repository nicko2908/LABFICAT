/**
 * Service del modulo: usuarios (solo administrador).
 *
 * Reglas:
 *  - Solo se gestionan usuarios con rol administrador, coordinador o analista.
 *  - El correo y el numero de documento son unicos.
 *  - Los usuarios creados por un administrador reciben una contrasena temporal
 *    y deben cambiarla en el primer inicio de sesion.
 *  - Un administrador no puede desactivarse ni quitarse su propio rol.
 *  - Siempre debe quedar al menos un administrador activo.
 */
import crypto from 'node:crypto';

import ApiError from '../utils/ApiError.js';
import { paginacion } from '../utils/paginacion.js';
import { crearRegexBusqueda } from '../utils/regex.js';
import { parseBoolean } from '../utils/booleanos.js';
import { traducirErrorMongoose } from '../utils/erroresMongoose.js';
import { ROLES } from '../config/constants.js';
import Rol from '../models/seguridad/Rol.js';
import Usuario from '../models/seguridad/Usuario.js';

const ROLES_PERSONAL = [
  ROLES.ADMINISTRADOR,
  ROLES.COORDINADOR,
  ROLES.ANALISTA,
];

const CAMPOS_ACTUALIZABLES = [
  'nombres',
  'apellidos',
  'tipo_documento',
  'numero_documento',
  'correo',
];

function normalizarCorreo(valor) {
  return String(valor || '').trim().toLowerCase();
}

function generarContrasenaTemporal() {
  // 12 caracteres base64url: mayusculas, minusculas y digitos.
  return crypto.randomBytes(9).toString('base64url');
}

async function obtenerRol(valor) {
  const nombre = String(valor || '').trim().toLowerCase();
  if (!ROLES_PERSONAL.includes(nombre)) {
    throw ApiError.badRequest(
      `rol debe ser uno de: ${ROLES_PERSONAL.join(', ')}`
    );
  }
  const rol = await Rol.findOne({ nombre });
  if (!rol) {
    throw new ApiError(500, `Rol ${nombre} no sembrado. Ejecute npm run seed`);
  }
  return rol;
}

async function contarAdminsActivos() {
  const rolAdmin = await Rol.findOne({ nombre: ROLES.ADMINISTRADOR }).select('_id');
  if (!rolAdmin) return 0;
  return Usuario.countDocuments({ rol: rolAdmin._id, activo: true });
}

async function validarDuplicados({ correo, numeroDocumento, excluirId = null }) {
  const filtro = {
    $or: [
      { correo: normalizarCorreo(correo) },
      { numero_documento: String(numeroDocumento || '').trim() },
    ],
  };
  if (excluirId) filtro._id = { $ne: excluirId };

  const existente = await Usuario.findOne(filtro).select('_id correo numero_documento').lean();
  if (existente) {
    throw ApiError.conflict(
      'Ya existe un usuario con ese correo o numero de documento',
      {
        correo: existente.correo,
        numero_documento: existente.numero_documento,
      }
    );
  }
}

/**
 * GET /usuarios
 * Lista solo personal (administrador, coordinador, analista).
 */
async function listar(query = {}) {
  const { page, limit, skip } = paginacion(query);
  const filtro = {};

  if (query.rol) {
    if (!ROLES_PERSONAL.includes(query.rol)) {
      throw ApiError.badRequest(
        `rol debe ser uno de: ${ROLES_PERSONAL.join(', ')}`
      );
    }
    const rol = await Rol.findOne({ nombre: query.rol }).select('_id');
    filtro.rol = rol ? rol._id : null;
  } else {
    const roles = await Rol.find({ nombre: { $in: ROLES_PERSONAL } }).select('_id');
    filtro.rol = { $in: roles.map((rol) => rol._id) };
  }

  if (query.activo !== undefined) {
    const activo = parseBoolean(query.activo);
    if (activo === null) throw ApiError.badRequest('activo debe ser true o false');
    filtro.activo = activo;
  }

  const rx = query.search !== undefined ? crearRegexBusqueda(query.search) : null;
  if (rx) {
    filtro.$or = [
      { nombres: rx },
      { apellidos: rx },
      { correo: rx },
      { numero_documento: rx },
    ];
  }

  const [items, total] = await Promise.all([
    Usuario.find(filtro)
      .populate('rol', 'nombre descripcion')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Usuario.countDocuments(filtro),
  ]);

  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}

/** GET /usuarios/:id */
async function obtenerPorId(id) {
  const usuario = await Usuario.findById(id).populate('rol', 'nombre descripcion');
  if (!usuario) throw ApiError.notFound('Usuario no encontrado');
  if (!esPersonal(usuario)) {
    throw ApiError.badRequest('El usuario no pertenece al personal del sistema');
  }
  return usuario;
}

function esPersonal(usuario) {
  const nombre = usuario?.rol?.nombre || usuario?.rol;
  return ROLES_PERSONAL.includes(nombre);
}

/**
 * POST /usuarios
 * @returns {Promise<{ usuario: object, contrasena_temporal: string|null }>}
 */
async function crear(datos = {}) {
  const rol = await obtenerRol(datos.rol);

  await validarDuplicados({
    correo: datos.correo,
    numeroDocumento: datos.numero_documento,
  });

  const contrasenaTemporal = datos.contrasena ? null : generarContrasenaTemporal();
  const contrasena = datos.contrasena || contrasenaTemporal;

  try {
    const usuario = new Usuario({
      rol: rol._id,
      nombres: String(datos.nombres).trim(),
      apellidos: String(datos.apellidos).trim(),
      tipo_documento: datos.tipo_documento,
      numero_documento: String(datos.numero_documento).trim(),
      correo: normalizarCorreo(datos.correo),
      activo: true,
      debe_cambiar_contrasena: true,
    });

    await usuario.establecerContrasena(String(contrasena));
    await usuario.save();
    await usuario.populate('rol', 'nombre descripcion');

    return { usuario, contrasena_temporal: contrasenaTemporal };
  } catch (err) {
    throw traducirErrorMongoose(err, { entidad: 'usuario' });
  }
}

/** PATCH /usuarios/:id */
async function actualizar(id, body = {}) {
  const actual = await Usuario.findById(id).populate('rol', 'nombre');
  if (!actual) throw ApiError.notFound('Usuario no encontrado');
  if (!esPersonal(actual)) {
    throw ApiError.badRequest('Los clientes se gestionan desde /clientes');
  }

  const cambios = {};
  for (const campo of CAMPOS_ACTUALIZABLES) {
    if (body[campo] !== undefined) cambios[campo] = body[campo];
  }
  if (Object.keys(cambios).length === 0) {
    throw ApiError.badRequest('No hay campos validos para actualizar');
  }

  if (cambios.correo !== undefined) cambios.correo = normalizarCorreo(cambios.correo);
  if (cambios.numero_documento !== undefined) {
    cambios.numero_documento = String(cambios.numero_documento).trim();
  }

  await validarDuplicados({
    correo: cambios.correo ?? actual.correo,
    numeroDocumento: cambios.numero_documento ?? actual.numero_documento,
    excluirId: actual._id,
  });

  try {
    const usuario = await Usuario.findByIdAndUpdate(id, cambios, {
      new: true,
      runValidators: true,
    }).populate('rol', 'nombre descripcion');
    if (!usuario) throw ApiError.notFound('Usuario no encontrado');
    return usuario;
  } catch (err) {
    throw traducirErrorMongoose(err, { entidad: 'usuario' });
  }
}

/** PATCH /usuarios/:id/estado */
async function cambiarEstado(id, body = {}, actorId = null) {
  if (typeof body.activo !== 'boolean') {
    throw ApiError.badRequest('activo debe ser true o false');
  }

  const usuario = await Usuario.findById(id).populate('rol', 'nombre');
  if (!usuario) throw ApiError.notFound('Usuario no encontrado');
  if (!esPersonal(usuario)) {
    throw ApiError.badRequest('Los clientes se gestionan desde /clientes');
  }

  if (!body.activo) {
    if (String(usuario._id) === String(actorId)) {
      throw ApiError.conflict('No puede desactivar su propio usuario');
    }
    if (usuario.rol?.nombre === ROLES.ADMINISTRADOR) {
      const admins = await contarAdminsActivos();
      if (admins <= 1) {
        throw ApiError.conflict(
          'Debe quedar al menos un administrador activo'
        );
      }
    }
  }

  usuario.activo = body.activo;
  await usuario.save();
  await usuario.populate('rol', 'nombre descripcion');
  return usuario;
}

/** PATCH /usuarios/:id/rol */
async function cambiarRol(id, body = {}, actorId = null) {
  const rol = await obtenerRol(body.rol);
  const usuario = await Usuario.findById(id).populate('rol', 'nombre');
  if (!usuario) throw ApiError.notFound('Usuario no encontrado');
  if (!esPersonal(usuario)) {
    throw ApiError.badRequest('Los clientes se gestionan desde /clientes');
  }

  if (String(usuario._id) === String(actorId)) {
    throw ApiError.conflict('No puede cambiar su propio rol');
  }

  if (
    usuario.rol?.nombre === ROLES.ADMINISTRADOR &&
    rol.nombre !== ROLES.ADMINISTRADOR
  ) {
    const admins = await contarAdminsActivos();
    if (admins <= 1) {
      throw ApiError.conflict('Debe quedar al menos un administrador activo');
    }
  }

  usuario.rol = rol._id;
  await usuario.save();
  await usuario.populate('rol', 'nombre descripcion');
  return usuario;
}

/** PATCH /usuarios/:id/contrasena */
async function resetContrasena(id, body = {}) {
  const usuario = await Usuario.findById(id).populate('rol', 'nombre');
  if (!usuario) throw ApiError.notFound('Usuario no encontrado');
  if (!esPersonal(usuario)) {
    throw ApiError.badRequest('Los clientes se gestionan desde /clientes');
  }

  const contrasenaTemporal = body.contrasena ? null : generarContrasenaTemporal();
  const contrasena = body.contrasena || contrasenaTemporal;

  await usuario.establecerContrasena(String(contrasena));
  usuario.debe_cambiar_contrasena = true;
  await usuario.save();
  await usuario.populate('rol', 'nombre descripcion');

  return { usuario, contrasena_temporal: contrasenaTemporal };
}

export {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  cambiarEstado,
  cambiarRol,
  resetContrasena,
  generarContrasenaTemporal,
  ROLES_PERSONAL,
};
export default {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  cambiarEstado,
  cambiarRol,
  resetContrasena,
  generarContrasenaTemporal,
  ROLES_PERSONAL,
};
