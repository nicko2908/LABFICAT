/**
 * Migracion 006 - Catalogo DIVIPOLA (departamentos y municipios).
 *
 * Carga/actualiza los 33 departamentos y 1.122 municipios desde
 * `src/data/divipola.json`. Es idempotente.
 *
 * Uso:
 *   node scripts/migraciones/006-divipola.js
 *   node scripts/migraciones/006-divipola.js --dry-run
 */
import 'dotenv/config';
import fs from 'node:fs';

import { connectDB, disconnectDB } from '../../src/config/database.js';
import { sembrarDivipola } from '../../src/seeds/divipola.js';

const dryRun = process.argv.includes('--dry-run');

async function main() {
  try {
    await connectDB({ autoIndex: false });

    if (dryRun) {
      const datos = JSON.parse(
        fs.readFileSync(new URL('../../src/data/divipola.json', import.meta.url), 'utf8')
      );
      const municipios = datos.departamentos.reduce(
        (total, departamento) => total + departamento.municipios.length,
        0
      );
      console.log(
        `[006] dry-run: se cargarian ${datos.departamentos.length} departamentos y ${municipios} municipios.`
      );
      return;
    }

    const resultado = await sembrarDivipola();
    console.log(
      `[006] Completado: ${resultado.departamentos} departamentos, ${resultado.municipios} municipios.`
    );
  } catch (error) {
    console.error('[006] Error:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

main();
