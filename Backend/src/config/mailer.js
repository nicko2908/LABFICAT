/**
 * Envío de correos por SMTP o Gmail API.
 * Expone enviarCorreo() reutilizable. Las reglas de qué se envía y cuándo
 * viven en services/notificacion/.
 */
import nodemailer from 'nodemailer';
import env from './env.js';
import ApiError from '../utils/ApiError.js';

const smtpTransporter = nodemailer.createTransport({
  host: env.mail.host,
  port: env.mail.port,
  secure: env.mail.secure,
  auth: env.mail.user
    ? { user: env.mail.user, pass: env.mail.pass }
    : undefined,
});

// Nodemailer compone correctamente el mensaje MIME (HTML, texto y adjuntos);
// Gmail API se encarga únicamente de transportarlo.
const mimeTransporter = nodemailer.createTransport({
  streamTransport: true,
  buffer: true,
  newline: 'unix',
});

let accessTokenCache = null;

async function obtenerAccessTokenGmail() {
  if (accessTokenCache?.venceEn > Date.now() + 60_000) {
    return accessTokenCache.valor;
  }

  const respuesta = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.mail.gmail.clientId,
      client_secret: env.mail.gmail.clientSecret,
      refresh_token: env.mail.gmail.refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  const datos = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok || !datos.access_token) {
    throw new ApiError(
      502,
      `No fue posible autenticar el correo con Gmail API (${respuesta.status})`
    );
  }

  accessTokenCache = {
    valor: datos.access_token,
    venceEn: Date.now() + Number(datos.expires_in || 3600) * 1000,
  };
  return accessTokenCache.valor;
}

async function enviarConGmailApi(opciones, reintentar = true) {
  const mensaje = await mimeTransporter.sendMail(opciones);
  const accessToken = await obtenerAccessTokenGmail();
  const respuesta = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        raw: Buffer.from(mensaje.message).toString('base64url'),
      }),
    }
  );

  if (respuesta.status === 401 && reintentar) {
    accessTokenCache = null;
    return enviarConGmailApi(opciones, false);
  }

  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new ApiError(
      502,
      `Gmail API rechazó el envío del correo (${respuesta.status})`
    );
  }

  return datos;
}

/**
 * @param {Object} opciones
 * @param {string|string[]} opciones.para  Destinatario(s)
 * @param {string} opciones.asunto
 * @param {string} [opciones.html]         Cuerpo HTML
 * @param {string} [opciones.texto]        Cuerpo alternativo en texto
 * @param {Array}  [opciones.adjuntos]     [{ filename, path|content }]
 */
async function enviarCorreo({ para, asunto, html, texto, adjuntos = [] }) {
  if (!env.mail.configurado) {
    throw new ApiError(503, `Proveedor de correo ${env.mail.provider} no configurado`);
  }

  const opciones = {
    from: env.mail.from,
    to: para,
    subject: asunto,
    html,
    text: texto,
    attachments: adjuntos,
  };

  if (env.mail.provider === 'gmailapi') {
    return enviarConGmailApi(opciones);
  }

  return smtpTransporter.sendMail(opciones);
}

const transporter = env.mail.provider === 'gmailapi' ? mimeTransporter : smtpTransporter;

export { transporter, enviarCorreo };
