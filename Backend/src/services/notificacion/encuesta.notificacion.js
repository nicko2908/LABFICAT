/**
 * Correos de notificacion del modulo encuesta.
 */
import { correoParaUsuario } from './plantilla.js';

export function correoEncuestaPendiente({ usuario, codigoSolicitud }) {
  return correoParaUsuario({
    usuario,
    titulo: 'Encuesta de satisfaccion pendiente',
    mensaje: `La solicitud ${codigoSolicitud} tiene el informe listo. Falta responder la encuesta.`,
    accion: 'Ingrese a "Mis encuestas" y registre su calificacion.',
  });
}

export function correoEncuestaRespondida({ coordinador, codigoSolicitud }) {
  return correoParaUsuario({
    usuario: coordinador,
    titulo: 'Encuesta respondida',
    mensaje: `El cliente respondio la encuesta de la solicitud ${codigoSolicitud}.`,
    accion: 'El detalle queda disponible para coordinacion, analistas y reportes.',
  });
}

export default { correoEncuestaPendiente, correoEncuestaRespondida };
