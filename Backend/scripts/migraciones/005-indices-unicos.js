/**
 * Migracion 005 - indices unicos de identidad.
 *
 * Verifica duplicados y crea los indices unicos que protegen:
 *   - Usuario.correo
 *   - Usuario.numero_documento
 *   - Cliente.usuario (1:1)
 *   - Cliente.nit (parcial: solo strings con valor)
 *
 * No elimina documentos. Si encuentra duplicados, los reporta y omite el
 * indice afectado para que el equipo decida como depurarlos.
 *
 * Uso:
 *   node scripts/migraciones/005-indices-unicos.js --dry-run
 *   node scripts/migraciones/005-indices-unicos.js
 *   node scripts/migraciones/005-indices-unicos.js --normalizar
 *
 * `--normalizar` pasa correos a minusculas/trim, recorta documentos y
 * convierte NIT vacios en null. Solo actua si no hay duplicados tras la
 * normalizacion.
 */
import 'dotenv/config';

import { connectDB, disconnectDB } from '../../src/config/database.js';
import Usuario from '../../src/models/seguridad/Usuario.js';
import Cliente from '../../src/models/clientes/Cliente.js';

const dryRun = process.argv.includes('--dry-run');
const normalizar = process.argv.includes('--normalizar');

function mismoKey(a = {}, b = {}) {
  const clavesA = Object.keys(a);
  const clavesB = Object.keys(b);
  return (
    clavesA.length === clavesB.length &&
    clavesB.every((clave) => a[clave] === b[clave])
  );
}

function mismoPartial(a = {}, b = {}) {
  return JSON.stringify(a) === JSON.stringify(b);
}

async function duplicadosCorreo() {
  return Usuario.aggregate([
    { $match: { correo: { $type: 'string' } } },
    {
      $group: {
        _id: { $toLower: { $trim: { input: '$correo' } } },
        total: { $sum: 1 },
        ids: { $push: '$_id' },
      },
    },
    { $match: { total: { $gt: 1 } } },
    { $limit: 20 },
  ]);
}

async function duplicadosDocumento() {
  return Usuario.aggregate([
    { $match: { numero_documento: { $type: 'string' } } },
    {
      $group: {
        _id: { $trim: { input: '$numero_documento' } },
        total: { $sum: 1 },
        ids: { $push: '$_id' },
      },
    },
    { $match: { total: { $gt: 1 } } },
    { $limit: 20 },
  ]);
}

async function duplicadosUsuarioCliente() {
  return Cliente.aggregate([
    { $group: { _id: '$usuario', total: { $sum: 1 }, ids: { $push: '$_id' } } },
    { $match: { total: { $gt: 1 } } },
    { $limit: 20 },
  ]);
}

async function duplicadosNit() {
  return Cliente.aggregate([
    { $match: { nit: { $type: 'string' } } },
    { $addFields: { nit_norm: { $trim: { input: '$nit' } } } },
    { $match: { nit_norm: { $ne: '' } } },
    {
      $group: {
        _id: '$nit_norm',
        total: { $sum: 1 },
        ids: { $push: '$_id' },
      },
    },
    { $match: { total: { $gt: 1 } } },
    { $limit: 20 },
  ]);
}

async function indiceActual(coleccion, keys) {
  const indices = await coleccion.indexes();
  return indices.find((indice) => mismoKey(indice.key, keys)) || null;
}

async function asegurarIndice({ coleccion, etiqueta, keys, options, conflictos }) {
  if (conflictos.length > 0) {
    console.warn(
      `[005] ${etiqueta}: ${conflictos.length} grupo(s) de duplicados. ` +
        'No se crea el indice unico hasta depurarlos.'
    );
    for (const grupo of conflictos) {
      console.warn(
        `      valor=${JSON.stringify(grupo._id)} total=${grupo.total} ids=${grupo.ids.join(', ')}`
      );
    }
    return { creado: false, motivo: 'duplicados' };
  }

  const actual = await indiceActual(coleccion, keys);
  const deseado = { unique: true, ...options };

  if (
    actual &&
    actual.unique === true &&
    mismoPartial(actual.partialFilterExpression || {}, options.partialFilterExpression || {})
  ) {
    console.log(`[005] ${etiqueta}: indice ya existe (${actual.name}).`);
    return { creado: false, motivo: 'existente' };
  }

  if (dryRun) {
    console.log(
      `[005] ${etiqueta}: se crearia ${JSON.stringify(keys)} ` +
        `(unique=true${options.partialFilterExpression ? ', partial' : ''}).`
    );
    return { creado: false, motivo: 'dry-run' };
  }

  if (actual) {
    console.log(`[005] ${etiqueta}: se reemplaza el indice ${actual.name}.`);
    await coleccion.dropIndex(actual.name);
  }

  await coleccion.createIndex(keys, deseado);
  console.log(`[005] ${etiqueta}: indice unico creado.`);
  return { creado: true, motivo: 'creado' };
}

async function normalizarDatos() {
  if (!normalizar) return;

  const [dupCorreo, dupDocumento, dupNit] = await Promise.all([
    duplicadosCorreo(),
    duplicadosDocumento(),
    duplicadosNit(),
  ]);

  if (dupCorreo.length > 0 || dupDocumento.length > 0 || dupNit.length > 0) {
    console.warn(
      '[005] Normalizacion omitida: hay duplicados que requieren revision manual.'
    );
    return;
  }

  if (dryRun) {
    console.log('[005] dry-run: se normalizarian correos, documentos y NIT.');
    return;
  }

  await Usuario.collection.updateMany(
    { correo: { $type: 'string' } },
    [
      {
        $set: {
          correo: { $toLower: { $trim: { input: '$correo' } } },
        },
      },
    ]
  );

  await Usuario.collection.updateMany(
    { numero_documento: { $type: 'string' } },
    [
      {
        $set: {
          numero_documento: { $trim: { input: '$numero_documento' } },
        },
      },
    ]
  );

  await Cliente.collection.updateMany(
    { nit: { $type: 'string' } },
    [
      {
        $set: {
          nit: {
            $let: {
              vars: { limpio: { $trim: { input: '$nit' } } },
              in: { $cond: [{ $eq: ['$$limpio', ''] }, null, '$$limpio'] },
            },
          },
        },
      },
    ]
  );

  console.log('[005] Datos normalizados (correo, documento y NIT).');
}

async function main() {
  try {
    await connectDB({ autoIndex: false });
    console.log(
      `[005] Inicio${dryRun ? ' (dry-run)' : ''}${normalizar ? ' + normalizar' : ''}.`
    );

    await normalizarDatos();

    const [dupCorreo, dupDocumento, dupUsuario, dupNit] = await Promise.all([
      duplicadosCorreo(),
      duplicadosDocumento(),
      duplicadosUsuarioCliente(),
      duplicadosNit(),
    ]);

    await asegurarIndice({
      coleccion: Usuario.collection,
      etiqueta: 'Usuario.correo',
      keys: { correo: 1 },
      options: { name: 'correo_1' },
      conflictos: dupCorreo,
    });

    await asegurarIndice({
      coleccion: Usuario.collection,
      etiqueta: 'Usuario.numero_documento',
      keys: { numero_documento: 1 },
      options: { name: 'numero_documento_1' },
      conflictos: dupDocumento,
    });

    await asegurarIndice({
      coleccion: Cliente.collection,
      etiqueta: 'Cliente.usuario',
      keys: { usuario: 1 },
      options: { name: 'usuario_1' },
      conflictos: dupUsuario,
    });

    await asegurarIndice({
      coleccion: Cliente.collection,
      etiqueta: 'Cliente.nit',
      keys: { nit: 1 },
      options: {
        name: 'nit_1',
        partialFilterExpression: { nit: { $type: 'string' } },
      },
      conflictos: dupNit,
    });

    console.log('[005] Completado.');
  } catch (error) {
    console.error('[005] Error:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

main();
