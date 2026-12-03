/**
 * Correos de notificacion generales del portafolio de servicios.
 */
import { correoParaUsuario } from './plantilla.js';

export function correoPortafolio({ usuario, titulo, mensaje, accion = null }) {
  return correoParaUsuario({ usuario, titulo, mensaje, accion });
}

export default { correoPortafolio };
