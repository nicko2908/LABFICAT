/**
 * Service del modulo: notificaciones.
 *
 * La notificacion en base de datos es la fuente de verdad de la campana. El
 * correo es un canal adicional: si SMTP falla, la notificacion se conserva y
 * el error solo se registra en consola.
 */
import ApiError from '../utils/ApiError.js';
import { paginacion } from '../utils/paginacion.js';
import { parseBoolean } from '../utils/booleanos.js';
import {
  ROLES,
  TIPO_NOTIFICACION,
  TIPO_NOTIFICACION_LISTA,
} from '../config/constants.js';
import Notificacion from '../models/sistema/Notificacion.js';
import Usuario from '../models/seguridad/Usuario.js';
import Rol from '../models/seguridad/Rol.js';
import Solicitud from '../models/servicios/Solicitud.js';
import Cliente from '../models/clientes/Cliente.js';
import { enviarCorreo } from '../config/mailer.js';
import { correoParaUsuario } from './notificacion/plantilla.js';

const POPULATE_USUARIO = { path: 'usuario', select: 'nombres apellidos correo' };

async function enviarCorreoSeguro(correo) {
  if (!correo || !correo.para) return;
  try {
    await enviarCorreo(correo);
  } catch (error) {
    console.error('[notificacion] No se pudo enviar el correo:', error.message);
  }
}

/**
 * Crea una notificacion y, opcionalmente, envia el correo asociado.
 *
 * @param {{
 *   usuario: object|string,
 *   tipo?: string,
 *   titulo: string,
 *   mensaje: string,
 *   referencia?: { modelo?: string, id?: string }|null,
 *   correo?: object|null,
 * }} params
 * @returns {Promise<object|null>}
 */
async function crearYEnviar({
  usuario,
  tipo = TIPO_NOTIFICACION.SISTEMA,
  titulo,
  mensaje,
  referencia = null,
  correo = null,
} = {}) {
  const usuarioId = usuario?._id || usuario;
  if (!usuarioId) return null;

  if (!TIPO_NOTIFICACION_LISTA.includes(tipo)) {
    throw ApiError.badRequest('tipo de notificacion invalido');
  }
  if (!titulo || !String(titulo).trim()) {
    throw ApiError.badRequest('titulo es obligatorio');
  }
  if (!mensaje || !String(mensaje).trim()) {
    throw ApiError.badRequest('mensaje es obligatorio');
  }

  let notificacion;
  try {
    notificacion = await Notificacion.create({
      usuario: usuarioId,
      tipo,
      titulo: String(titulo).trim(),
      mensaje: String(mensaje).trim(),
      referencia: referencia || null,
    });
  } catch (error) {
    console.error('[notificacion] No se pudo guardar:', error.message);
    return null;
  }

  await enviarCorreoSeguro(correo);
  return notificacion;
}

/**
 * Notifica al usuario dueno de una solicitud.
 */
async function notificarClienteSolicitud(solicitudId, { tipo, titulo, mensaje, referencia = null, correoBuilder = null } = {}) {
  const solicitud = await Solicitud.findById(solicitudId).select('cliente').lean();
  if (!solicitud) return null;

  const cliente = await Cliente.findById(solicitud.cliente)
    .populate('usuario', 'nombres apellidos correo')
    .lean();
  if (!cliente?.usuario) return null;

  const correo = correoBuilder
    ? correoBuilder(cliente.usuario)
    : correoParaUsuario({ usuario: cliente.usuario, titulo, mensaje });

  return crearYEnviar({
    usuario: cliente.usuario._id,
    tipo,
    titulo,
    mensaje,
    referencia,
    correo,
  });
}

/**
 * Notifica a todos los coordinadores y administradores activos.
 */
async function notificarCoordinadores({ tipo, titulo, mensaje, referencia = null, correoBuilder = null } = {}) {
  const roles = await Rol.find({
    nombre: { $in: [ROLES.COORDINADOR, ROLES.ADMINISTRADOR] },
  }).select('_id').lean();

  if (roles.length === 0) return [];

  const usuarios = await Usuario.find({
    rol: { $in: roles.map((rol) => rol._id) },
    activo: true,
  }).select('nombres apellidos correo').lean();

  const resultados = [];
  for (const usuario of usuarios) {
    const correo = correoBuilder
      ? correoBuilder(usuario)
      : correoParaUsuario({ usuario, titulo, mensaje });

    resultados.push(
      await crearYEnviar({
        usuario: usuario._id,
        tipo,
        titulo,
        mensaje,
        referencia,
        correo,
      })
    );
  }

  return resultados.filter(Boolean);
}

/** GET /notificaciones */
async function listar(usuarioId, query = {}) {
  if (!usuarioId) throw ApiError.unauthorized();
  const { page, limit, skip } = paginacion(query);
  const filtro = { usuario: usuarioId };

  if (query.leida !== undefined) {
    const leida = parseBoolean(query.leida);
    if (leida === null) {
      throw ApiError.badRequest('leida debe ser true o false');
    }
    filtro.leida = leida;
  }

  if (query.tipo) {
    if (!TIPO_NOTIFICACION_LISTA.includes(query.tipo)) {
      throw ApiError.badRequest('tipo de notificacion invalido');
    }
    filtro.tipo = query.tipo;
  }

  const [items, total] = await Promise.all([
    Notificacion.find(filtro)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notificacion.countDocuments(filtro),
  ]);

  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}

/** GET /notificaciones/resumen */
async function resumen(usuarioId) {
  if (!usuarioId) throw ApiError.unauthorized();

  const [noLeidas, items] = await Promise.all([
    Notificacion.countDocuments({ usuario: usuarioId, leida: false }),
    Notificacion.find({ usuario: usuarioId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate(POPULATE_USUARIO),
  ]);

  return { no_leidas: noLeidas, items };
}

/** PATCH /notificaciones/:id/leida */
async function marcarLeida(id, usuarioId) {
  if (!usuarioId) throw ApiError.unauthorized();

  const doc = await Notificacion.findOneAndUpdate(
    { _id: id, usuario: usuarioId },
    { $set: { leida: true, leida_en: new Date() } },
    { new: true }
  );

  if (!doc) throw ApiError.notFound('Notificacion no encontrada');
  return doc;
}

/** PATCH /notificaciones/leer-todas */
async function marcarTodas(usuarioId) {
  if (!usuarioId) throw ApiError.unauthorized();

  const resultado = await Notificacion.updateMany(
    { usuario: usuarioId, leida: false },
    { $set: { leida: true, leida_en: new Date() } }
  );

  return { actualizadas: resultado.modifiedCount || 0 };
}

async function contarNoLeidas(usuarioId) {
  if (!usuarioId) return 0;
  return Notificacion.countDocuments({ usuario: usuarioId, leida: false });
}

export {
  crearYEnviar,
  notificarClienteSolicitud,
  notificarCoordinadores,
  listar,
  resumen,
  marcarLeida,
  marcarTodas,
  contarNoLeidas,
};
export default {
  crearYEnviar,
  notificarClienteSolicitud,
  notificarCoordinadores,
  listar,
  resumen,
  marcarLeida,
  marcarTodas,
  contarNoLeidas,
};
