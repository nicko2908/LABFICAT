/**
 * Transporte de correo (Nodemailer) para el envio de correos.
 * Soporta SMTP clasico y Gmail con OAuth2 (XOAUTH2).
 * Expone enviarCorreo() reutilizable. Las reglas de "que se envia
 * y cuando" viven en services/notificacion/.
 */
import nodemailer from 'nodemailer';
import env from './env.js';
import ApiError from '../utils/ApiError.js';

function crearTransporter() {
  if (env.mail.transport === 'json') {
    return nodemailer.createTransport({ jsonTransport: true });
  }

  if (env.mail.provider === 'gmailapi') {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: env.mail.gmail.user,
        clientId: env.mail.gmail.clientId,
        clientSecret: env.mail.gmail.clientSecret,
        refreshToken: env.mail.gmail.refreshToken,
      },
    });
  }

  return nodemailer.createTransport({
    host: env.mail.host,
    port: env.mail.port,
    secure: env.mail.secure,
    auth: env.mail.user
      ? { user: env.mail.user, pass: env.mail.pass }
      : undefined,
  });
}

const transporter = crearTransporter();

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
    const variables =
      env.mail.provider === 'gmailapi'
        ? 'GMAIL_USER, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET y GMAIL_REFRESH_TOKEN'
        : 'MAIL_HOST, MAIL_USER y MAIL_PASS';
    throw new ApiError(503, `Correo no configurado: defina ${variables} en .env`);
  }

  return transporter.sendMail({
    from: env.mail.from,
    to: para,
    subject: asunto,
    html,
    text: texto,
    attachments: adjuntos,
  });
}

export { transporter, enviarCorreo };
