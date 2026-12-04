/**
 * Migración 005 - Encuestas por informe.
 *
 * Una encuesta existente por solicitud se asocia al informe más reciente de
 * dicha solicitud. Si hay varias, las restantes requerirán una encuesta nueva.
 * Es idempotente. Uso:
 *   node scripts/migraciones/005-encuestas-por-informe.js [--dry-run]
 */
import 'dotenv/config';

import { connectDB, disconnectDB } from '../../src/config/database.js';
import Encuesta from '../../src/models/calidad/Encuesta.js';
import Informe from '../../src/models/calidad/Informe.js';
import Muestra from '../../src/models/laboratorio/Muestra.js';

const dryRun = process.argv.includes('--dry-run');

async function main() {
  try {
    await connectDB();
    const encuestas = await Encuesta.find({ informe: { $exists: false } }).lean();
    console.log(`[005] Encuestas legadas sin informe: ${encuestas.length}.`);

    for (const encuesta of encuestas) {
      const muestras = await Muestra.find({ solicitud: encuesta.solicitud }).select('_id').lean();
      const informe = await Informe.findOne({
        muestra: { $in: muestras.map((muestra) => muestra._id) },
      })
        .sort({ fecha_generacion: -1 })
        .select('_id')
        .lean();

      if (!informe) {
        console.warn(`[005] Encuesta ${encuesta._id}: no se encontró informe; requiere revisión manual.`);
        continue;
      }

      if (!dryRun) {
        await Encuesta.collection.updateOne(
          { _id: encuesta._id },
          { $set: { informe: informe._id } }
        );
      }
    }

    if (!dryRun) {
      await Encuesta.collection.dropIndex('solicitud_1').catch(() => {});
      await Encuesta.collection.createIndex({ informe: 1 }, { unique: true, name: 'informe_1' });
      console.log('[005] Referencias e índice de informe actualizados.');
    }
  } catch (error) {
    console.error('[005] Error:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

main();
