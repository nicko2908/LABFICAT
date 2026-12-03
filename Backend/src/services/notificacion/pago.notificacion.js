/**
 * Correos de notificacion del modulo pago.
 */
import { correoParaUsuario } from './plantilla.js';

export function correoPagoReportado({ coordinador, codigoCupon }) {
  return correoParaUsuario({
    usuario: coordinador,
    titulo: 'Pago reportado por el cliente',
    mensaje: `El cliente reporto el pago del cupon ${codigoCupon}. Esta pendiente de verificacion.`,
    accion: 'Ingrese a LABFICAT, modulo de pagos, para aprobar o rechazar el soporte.',
  });
}

export function correoPagoValidado({ usuario, decision, codigoCupon }) {
  const aprobado = decision === 'APROBADO';
  return correoParaUsuario({
    usuario,
    titulo: aprobado ? 'Pago aprobado' : 'Pago rechazado',
    mensaje: aprobado
      ? `El pago del cupon ${codigoCupon} fue aprobado.`
      : `El pago del cupon ${codigoCupon} fue rechazado. Puede corregir la referencia y reenviarlo.`,
    accion: aprobado
      ? 'Continue con la recepcion de la muestra.'
      : 'Ingrese a "Mis pagos" para reenviar el soporte.',
  });
}

export default { correoPagoReportado, correoPagoValidado };
