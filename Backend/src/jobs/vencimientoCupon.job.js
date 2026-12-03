/**
 * Job: vencimiento de cupones GENERADOS (RF-24).
 *
 * Marca como VENCIDO todo cupon generado cuya fecha_vencimiento ya paso y
 * notifica al cliente.
 */
import cron from 'node-cron';
import CuponPago from '../models/servicios/CuponPago.js';
import Cotizacion from '../models/servicios/Cotizacion.js';
import {
  ESTADO_CUPON,
  TIPO_NOTIFICACION,
} from '../config/constants.js';
import { notificarClienteSolicitud } from '../services/notificacion.service.js';
import { correoVencimientoCupon } from '../services/notificacion/recordatorio.notificacion.js';

async function ejecutar({ ahora = new Date() } = {}) {
  const cupones = await CuponPago.find({
    estado: ESTADO_CUPON.GENERADO,
    fecha_vencimiento: { $lt: ahora },
  });

  let vencidos = 0;

  for (const cupon of cupones) {
    cupon.estado = ESTADO_CUPON.VENCIDO;
    await cupon.save();
    vencidos += 1;

    const cotizacion = await Cotizacion.findById(cupon.cotizacion)
      .select('solicitud codigo_cotizacion')
      .lean();

    if (cotizacion) {
      try {
        await notificarClienteSolicitud(cotizacion.solicitud, {
          tipo: TIPO_NOTIFICACION.CUPON,
          titulo: 'Cupon de pago vencido',
          mensaje: `El cupon ${cupon.codigo_cupon || ''} vencio sin registrar el pago.`,
          referencia: { modelo: 'CuponPago', id: cupon._id },
          correoBuilder: (usuario) =>
            correoVencimientoCupon({
              usuario,
              codigoCupon: cupon.codigo_cupon,
            }),
        });
      } catch (error) {
        console.error('[job:vencimiento] Notificacion fallida:', error.message);
      }
    }
  }

  return { vencidos };
}

function start() {
  return cron.schedule(
    '0 7 * * *',
    () => {
      ejecutar().catch((error) =>
        console.error('[job:vencimiento] Error:', error.message)
      );
    },
    { timezone: 'America/Bogota' }
  );
}

export { ejecutar, start };
export default { ejecutar, start };
