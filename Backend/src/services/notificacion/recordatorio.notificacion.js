/**
 * Correos de notificacion de recordatorios.
 */
import { correoParaUsuario } from './plantilla.js';

export function correoRecordatorioCupon({ usuario, codigoCupon, dias }) {
  return correoParaUsuario({
    usuario,
    titulo: 'Recordatorio de cupon de pago',
    mensaje: `El cupon ${codigoCupon} sigue pendiente. Han transcurrido ${dias} dias.`,
    accion: 'Solicite el codigo de pago a Produccion de Centro o consulte con el laboratorio.',
  });
}

export function correoVencimientoCupon({ usuario, codigoCupon }) {
  return correoParaUsuario({
    usuario,
    titulo: 'Cupon de pago vencido',
    mensaje: `El cupon ${codigoCupon} vencio sin registrar el pago.`,
    accion: 'Contacte al laboratorio para solicitar un nuevo cupon.',
  });
}

export default { correoRecordatorioCupon, correoVencimientoCupon };
