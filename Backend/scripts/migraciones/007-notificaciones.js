/**
 * Migracion 007 - indices de notificaciones.
 *
 * En produccion Mongoose no crea indices automaticamente (autoIndex=false).
 * Esta migracion crea los indices declarados en el modelo.
 *
 * Uso:
 *   node scripts/migraciones/007-notificaciones.js --dry-run
 *   node scripts/migraciones/007-notificaciones.js
 */
import 'dotenv/config';

import { connectDB, disconnectDB } from '../../src/config/database.js';
import Notificacion from '../../src/models/sistema/Notificacion.js';

const dryRun = process.argv.includes('--dry-run');

async function main() {
  try {
    await connectDB({ autoIndex: false });

    if (dryRun) {
      console.log('[007] dry-run: se crearian los indices de notificaciones.');
      return;
    }

    await Notificacion.createIndexes();
    console.log('[007] Indices de notificaciones creados/verificados.');
  } catch (error) {
    console.error('[007] Error:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

main();
