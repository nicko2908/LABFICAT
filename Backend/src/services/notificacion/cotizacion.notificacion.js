/**
 * Correos de notificacion del modulo cotizacion.
 */
import { correoParaUsuario } from './plantilla.js';

export function correoNuevaCotizacion({ usuario, codigo, solicitud }) {
  return correoParaUsuario({
    usuario,
    titulo: 'Cotizacion disponible',
    mensaje: `La cotizacion ${codigo} de la solicitud ${solicitud} esta lista para revisar y firmar.`,
    accion: 'Ingrese a LABFICAT, abra "Mis cotizaciones" y acepte o rechace la propuesta.',
  });
}

export function correoDecisionCotizacion({ usuario, codigo, decision }) {
  return correoParaUsuario({
    usuario,
    titulo: `Cotizacion ${String(decision).toLowerCase()}`,
    mensaje: `La cotizacion ${codigo} fue ${String(decision).toLowerCase()} por el cliente.`,
    accion: 'Revise la solicitud en el modulo de cotizaciones.',
  });
}

export default { correoNuevaCotizacion, correoDecisionCotizacion };
