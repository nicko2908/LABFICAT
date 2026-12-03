/**
 * Job: recordatorio de cupones PENDIENTES (RF-24).
 *
 * Revisa cupones que llevan mas de N dias sin codigo de pago y avisa a
 * Produccion de Centro y a los coordinadores. No envia mas de un recordatorio
 * por cupon cada 24 horas.
 */
import cron from 'node-cron';
import CuponPago from '../models/servicios/CuponPago.js';
import Cotizacion from '../models/servicios/Cotizacion.js';
import ConfiguracionSistema from '../models/sistema/ConfiguracionSistema.js';
import {
  CONFIGURACION_CLAVES,
  ESTADO_CUPON,
  TIPO_NOTIFICACION,
} from '../config/constants.js';
import env from '../config/env.js';
import { enviarCorreo } from '../config/mailer.js';
import { construirCorreo } from '../services/notificacion/plantilla.js';
import { notificarCoordinadores } from '../services/notificacion.service.js';

const HORAS_ENTRE_RECORDATORIOS = 24;

function fechaUltimoRecordatorio(cupon) {
  const fechas = (cupon.recordatorios || [])
    .map((recordatorio) => new Date(recordatorio.fecha_envio).getTime())
    .filter((valor) => Number.isFinite(valor));
  return fechas.length > 0 ? Math.max(...fechas) : 0;
}

async function ejecutar({ ahora = new Date(), umbralDias = null } = {}) {
  const configUmbral = await ConfiguracionSistema.findOne({
    clave: CONFIGURACION_CLAVES.CUPON_UMBRAL_RECORDATORIO_DIAS,
  }).lean();
  const configDias = Number(configUmbral?.valor);
  const dias =
    umbralDias ??
    (Number.isFinite(configDias)
      ? configDias
      : env.negocio.cuponUmbralRecordatorioDias);

  const limite = new Date(ahora);
  limite.setDate(limite.getDate() - (Number.isFinite(dias) ? dias : 5));

  const cupones = await CuponPago.find({
    estado: ESTADO_CUPON.PENDIENTE,
    fecha_solicitud: { $lte: limite },
  });

  let notificados = 0;

  for (const cupon of cupones) {
    if (
      fechaUltimoRecordatorio(cupon) >
      ahora.getTime() - HORAS_ENTRE_RECORDATORIOS * 60 * 60 * 1000
    ) {
      continue;
    }

    const cotizacion = await Cotizacion.findById(cupon.cotizacion)
      .select('codigo_cotizacion solicitud')
      .lean();

    cupon.recordatorios.push({ fecha_envio: ahora });
    await cupon.save();

    await notificarCoordinadores({
      tipo: TIPO_NOTIFICACION.CUPON,
      titulo: 'Cupon pendiente de generacion',
      mensaje: `El cupon de la cotizacion ${cotizacion?.codigo_cotizacion || ''} lleva mas de ${dias} dias pendiente.`,
      referencia: { modelo: 'CuponPago', id: cupon._id },
    });

    const configEmail = await ConfiguracionSistema.findOne({
      clave: CONFIGURACION_CLAVES.PRODUCCION_CENTRO_EMAIL,
    }).lean();
    const para = configEmail?.valor || env.mail.toProduccion;

    if (para && env.mail.configurado) {
      try {
        const correo = construirCorreo({
          titulo: 'Recordatorio de cupon de pago',
          mensaje: `La cotizacion ${cotizacion?.codigo_cotizacion || ''} lleva mas de ${dias} dias sin codigo de cupon.`,
          nombre: 'Produccion de Centro',
          accion: 'Genere el codigo de pago y registrelo en LABFICAT.',
        });
        await enviarCorreo({ para, asunto: 'LABFICAT - Cupon pendiente', ...correo });
      } catch (error) {
        console.error('[job:recordatorio] Correo fallido:', error.message);
      }
    }

    notificados += 1;
  }

  return {
    revisados: cupones.length,
    notificados,
    umbral_dias: dias,
  };
}

function start() {
  return cron.schedule(
    '0 6 * * *',
    () => {
      ejecutar().catch((error) =>
        console.error('[job:recordatorio] Error:', error.message)
      );
    },
    { timezone: 'America/Bogota' }
  );
}

export { ejecutar, start };
export default { ejecutar, start };
