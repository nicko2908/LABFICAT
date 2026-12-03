/**
 * Job: limpieza de tokens de recuperacion.
 *
 * Elimina tokens vencidos y tokens usados con mas de 7 dias de antiguedad.
 */
import cron from 'node-cron';
import TokenRecuperacion from '../models/seguridad/TokenRecuperacion.js';

const DIAS_RETENCION_USADOS = 7;

async function ejecutar({ ahora = new Date() } = {}) {
  const limiteUsados = new Date(ahora);
  limiteUsados.setDate(limiteUsados.getDate() - DIAS_RETENCION_USADOS);

  const resultado = await TokenRecuperacion.deleteMany({
    $or: [
      { fecha_expiracion: { $lt: ahora } },
      { usado: true, updatedAt: { $lt: limiteUsados } },
    ],
  });

  return { eliminados: resultado.deletedCount || 0 };
}

function start() {
  return cron.schedule(
    '0 3 * * *',
    () => {
      ejecutar().catch((error) =>
        console.error('[job:limpiezaTokens] Error:', error.message)
      );
    },
    { timezone: 'America/Bogota' }
  );
}

export { ejecutar, start };
export default { ejecutar, start };
