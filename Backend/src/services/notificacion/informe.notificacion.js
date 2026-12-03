/**
 * Correos de notificacion del modulo informe.
 */
import { correoParaUsuario } from './plantilla.js';

export function correoInformeListo({ usuario, codigoMuestra }) {
  return correoParaUsuario({
    usuario,
    titulo: 'Informe de resultados disponible',
    mensaje: `El informe de la muestra ${codigoMuestra} ya esta disponible.`,
    accion: 'Responda la encuesta de satisfaccion para habilitar la descarga del informe.',
  });
}

export default { correoInformeListo };
