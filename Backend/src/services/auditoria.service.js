/**
 * Service del modulo: auditoria (RNF-03 / RF-27).
 *
 * - La bitacora es append-only: solo se registra y se consulta.
 * - Los tokens de recuperacion se guardan hasheados y son de un solo uso.
 */
import crypto from 'node:crypto';
import { crearRegexBusqueda } from '../utils/regex.js';
import { paginacion } from '../utils/paginacion.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import Auditoria from '../models/seguridad/Auditoria.js';
import TokenRecuperacion from '../models/seguridad/TokenRecuperacion.js';
import Usuario from '../models/seguridad/Usuario.js';
import { enviarCorreoRecuperacion } from './notificacion/recuperacion.notificacion.js';

const POPULATE_AUDITORIA = [{ path: 'usuario', select: 'nombres apellidos correo rol' }];

/**
 * Hash de un codigo de recuperacion.
 *
 * El codigo es corto (6 digitos), asi que no se guarda con SHA-256 pelado:
 * se usa HMAC-SHA256 con un secreto del servidor. Se conserva ademas el hash
 * legado (SHA-256) para validar tokens creados antes de este cambio.
 */
function hashCodigoRecuperacion(codigo) {
  return crypto
    .createHmac('sha256', env.recoveryCodeSecret)
    .update(String(codigo))
    .digest('hex');
}

function hashLegado(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function coincideHash(registro, codigo) {
  const esperado = String(registro.token_hash);
  return (
    esperado === hashCodigoRecuperacion(codigo) ||
    esperado === hashLegado(codigo)
  );
}

/** Genera un codigo numerico de 6 digitos (000000-999999). */
function generarCodigoRecuperacion() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

/** GET /auditoria — lista paginada de solo lectura. */
async function listar(query = {}) {
  const { page, limit, skip } = paginacion(query);
  const filtro = {};
  if (query.usuario) filtro.usuario = query.usuario;
  const rx = query.accion !== undefined ? crearRegexBusqueda(query.accion) : null;
  if (rx) filtro.accion = rx;
  if (query.desde || query.hasta) {
    filtro.fecha_hora = {};
    if (query.desde) filtro.fecha_hora.$gte = new Date(query.desde);
    if (query.hasta) filtro.fecha_hora.$lte = new Date(query.hasta);
  }

  const [items, total] = await Promise.all([
    Auditoria.find(filtro).populate(POPULATE_AUDITORIA).sort({ fecha_hora: -1 }).skip(skip).limit(limit),
    Auditoria.countDocuments(filtro),
  ]);

  return { items, total, page, pages: Math.ceil(total / limit) || 1 };
}

/** GET /auditoria/:id */
async function obtenerPorId(id) {
  const doc = await Auditoria.findById(id).populate(POPULATE_AUDITORIA);
  if (!doc) throw ApiError.notFound('Registro no encontrado');
  return doc;
}

/** POST /auditoria — registra una accion. */
async function registrar(body = {}, ipPorDefecto = null) {
  const { usuario, accion, ip } = body;
  if (!usuario || !accion) throw ApiError.badRequest('usuario y accion son obligatorios');

  const existe = await Usuario.exists({ _id: usuario });
  if (!existe) throw ApiError.badRequest('El usuario indicado no existe');

  const doc = await Auditoria.create({
    usuario,
    accion: String(accion).trim(),
    ip: ip || ipPorDefecto || null,
  });
  await doc.populate(POPULATE_AUDITORIA);
  return doc;
}

/**
 * POST /auditoria/recuperacion/solicitar — RF-27.
 * Siempre devuelve null: no revela si el correo existe ni expone el codigo.
 *
 * Genera un codigo numerico de 6 digitos, invalida los codigos anteriores del
 * usuario y evita reenvios consecutivos dentro de la ventana configurada.
 */
async function solicitarRecuperacion(correo) {
  if (!correo) throw ApiError.badRequest('correo es obligatorio');

  const usuario = await Usuario.findOne({
    correo: String(correo).toLowerCase().trim(),
  });
  if (!usuario) return null;

  const reenvioSegundos = env.negocio.codigoRecuperacionReenvioSegundos || 60;
  const ultimo = await TokenRecuperacion.findOne({ usuario: usuario._id }).sort({
    createdAt: -1,
  });

  if (
    ultimo &&
    !ultimo.usado &&
    Date.now() - ultimo.createdAt.getTime() < reenvioSegundos * 1000
  ) {
    // Ya se envio un codigo hace muy poco. Se responde igual (202) para no
    // revelar el estado de la cuenta.
    return null;
  }

  const codigo = generarCodigoRecuperacion();
  const minutos = env.negocio.tokenRecuperacionMinutos || 30;

  // Solo el ultimo codigo puede usarse.
  await TokenRecuperacion.updateMany(
    { usuario: usuario._id, usado: false },
    { $set: { usado: true } }
  );

  const registro = await TokenRecuperacion.create({
    usuario: usuario._id,
    token_hash: hashCodigoRecuperacion(codigo),
    fecha_expiracion: new Date(Date.now() + minutos * 60 * 1000),
    usado: false,
    intentos: 0,
  });

  try {
    await enviarCorreoRecuperacion({ usuario, token: codigo, minutos });
  } catch (error) {
    // Si el correo no se pudo enviar, el codigo no sirve: se elimina.
    await TokenRecuperacion.deleteOne({ _id: registro._id }).catch(() => {});
    console.error('[recuperacion] No se pudo enviar el correo:', error.message);
  }

  return null;
}

/**
 * POST /auditoria/recuperacion/consumir — RF-27.
 *
 * Acepta `codigo` (nuevo, 6-8 digitos) o `token` (compatibilidad). Si se envia
 * `correo`, los intentos fallidos se cuentan sobre el ultimo codigo del
 * usuario y se bloquea al llegar al maximo. Sin correo se conserva el flujo
 * legado por hash, protegido por el rate limit del endpoint.
 */
async function consumirRecuperacion(body = {}) {
  const codigo = body.codigo !== undefined ? body.codigo : body.token;
  const { nueva } = body;
  const correo = body.correo
    ? String(body.correo).toLowerCase().trim()
    : null;

  if (!codigo || !nueva) {
    throw ApiError.badRequest('codigo y nueva son obligatorios');
  }
  if (String(nueva).length < 8) {
    throw ApiError.badRequest('La nueva contrasena debe tener minimo 8 caracteres');
  }

  let registro;

  if (correo) {
    const usuario = await Usuario.findOne({ correo }).select('_id');
    if (!usuario) throw ApiError.badRequest('Codigo invalido o vencido');

    registro = await TokenRecuperacion.findOne({
      usuario: usuario._id,
      usado: false,
    }).sort({ createdAt: -1 });

    if (!registro) throw ApiError.badRequest('Codigo invalido o vencido');
    if (registro.fecha_expiracion < new Date()) {
      throw ApiError.badRequest('Codigo vencido');
    }

    const maxIntentos = env.negocio.codigoRecuperacionIntentos || 5;
    const intentos = Number(registro.intentos) || 0;
    if (intentos >= maxIntentos) {
      throw ApiError.badRequest(
        'Codigo bloqueado por demasiados intentos. Solicite uno nuevo'
      );
    }

    if (!coincideHash(registro, codigo)) {
      registro.intentos = intentos + 1;
      await registro.save();
      throw ApiError.badRequest('Codigo invalido');
    }
  } else {
    registro = await TokenRecuperacion.findOne({
      $or: [
        { token_hash: hashCodigoRecuperacion(codigo) },
        { token_hash: hashLegado(codigo) },
      ],
      usado: false,
    });

    if (!registro) throw ApiError.badRequest('Codigo invalido o ya usado');
    if (registro.fecha_expiracion < new Date()) {
      throw ApiError.badRequest('Codigo vencido');
    }
  }

  const usuario = await Usuario.findById(registro.usuario).select(
    '+contrasena_hash'
  );
  if (!usuario) throw ApiError.notFound('Usuario no encontrado');

  await usuario.establecerContrasena(String(nueva));
  usuario.intentosFallidos = 0;
  usuario.bloqueadoHasta = null;
  await usuario.save();

  registro.usado = true;
  await registro.save();

  // Un codigo nuevo invalida cualquier otro pendiente del mismo usuario.
  await TokenRecuperacion.updateMany(
    { usuario: registro.usuario, usado: false },
    { $set: { usado: true } }
  );

  return null;
}

export {
  listar,
  obtenerPorId,
  registrar,
  solicitarRecuperacion,
  consumirRecuperacion,
  generarCodigoRecuperacion,
  hashCodigoRecuperacion,
};
export default {
  listar,
  obtenerPorId,
  registrar,
  solicitarRecuperacion,
  consumirRecuperacion,
  generarCodigoRecuperacion,
  hashCodigoRecuperacion,
};
