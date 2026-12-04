import ApiError from '../utils/ApiError.js';
import { paginacion } from '../utils/paginacion.js';
import Notificacion from '../models/seguridad/Notificacion.js';
import Usuario from '../models/seguridad/Usuario.js';
import Rol from '../models/seguridad/Rol.js';
import Cliente from '../models/clientes/Cliente.js';
import { emitirNotificacion } from '../socket.js';

async function crearNotificacion(datos) {
  const notificacion = await Notificacion.create(datos);
  emitirNotificacion(notificacion.toObject());
  return notificacion;
}

async function notificarRoles({ roles, ...datos }) {
  const rolesDocs = await Rol.find({ nombre: { $in: roles } }).select('_id').lean();
  if (rolesDocs.length === 0) return [];
  const usuarios = await Usuario.find({
    rol: { $in: rolesDocs.map((rol) => rol._id) },
    activo: true,
  }).select('_id');
  return Promise.all(
    usuarios.map((usuario) => crearNotificacion({ ...datos, destinatario: usuario._id }))
  );
}

async function notificarCliente({ clienteId, ...datos }) {
  const cliente = await Cliente.findById(clienteId).select('usuario');
  if (!cliente?.usuario) return null;
  return crearNotificacion({ ...datos, destinatario: cliente.usuario });
}

async function listarMias(usuarioId, query = {}) {
  const { page, limit, skip } = paginacion(query);
  const filtro = { destinatario: usuarioId };
  if (query.solo_no_leidas === 'true') filtro.leida_en = null;

  const [items, total, noLeidas] = await Promise.all([
    Notificacion.find(filtro).sort({ creada_en: -1 }).skip(skip).limit(limit).lean(),
    Notificacion.countDocuments(filtro),
    Notificacion.countDocuments({ destinatario: usuarioId, leida_en: null }),
  ]);
  return { items, total, no_leidas: noLeidas, page, pages: Math.ceil(total / limit) || 1 };
}

async function resumen(usuarioId) {
  const [no_leidas, por_tipo] = await Promise.all([
    Notificacion.countDocuments({ destinatario: usuarioId, leida_en: null }),
    Notificacion.aggregate([
      { $match: { destinatario: usuarioId, leida_en: null } },
      { $group: { _id: '$recurso_tipo', total: { $sum: 1 } } },
    ]),
  ]);
  return {
    no_leidas,
    por_tipo: Object.fromEntries(por_tipo.map((item) => [item._id, item.total])),
  };
}

async function marcarLeida({ id, usuarioId }) {
  const notificacion = await Notificacion.findOneAndUpdate(
    { _id: id, destinatario: usuarioId },
    { $set: { leida_en: new Date() } },
    { new: true }
  );
  if (!notificacion) throw ApiError.notFound('Notificación no encontrada');
  return notificacion;
}

async function marcarTodasLeidas(usuarioId) {
  const resultado = await Notificacion.updateMany(
    { destinatario: usuarioId, leida_en: null },
    { $set: { leida_en: new Date() } }
  );
  return { actualizadas: resultado.modifiedCount };
}

export {
  crearNotificacion,
  notificarRoles,
  notificarCliente,
  listarMias,
  resumen,
  marcarLeida,
  marcarTodasLeidas,
};
