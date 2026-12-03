/**
 * Semilla del catalogo DIVIPOLA (Departamentos y municipios de Colombia).
 *
 * Fuente: catalogo DANE empaquetado en `src/data/divipola.json`
 * (33 departamentos y 1.122 municipios, codigos como string).
 *
 * Es idempotente: actualiza nombres y relaciones por codigo, sin borrar.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import Departamento from '../models/clientes/Departamento.js';
import Municipio from '../models/clientes/Municipio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUTA_DIVIPOLA = path.resolve(__dirname, '..', 'data', 'divipola.json');

const DATOS = JSON.parse(fs.readFileSync(RUTA_DIVIPOLA, 'utf8'));
const TAMANO_LOTE = 500;

async function sembrarDivipola() {
  const departamentos = DATOS.departamentos;

  await Departamento.bulkWrite(
    departamentos.map((departamento) => ({
      updateOne: {
        filter: { codigo: departamento.codigo },
        update: {
          $set: {
            nombre: departamento.nombre,
            activo: true,
          },
        },
        upsert: true,
      },
    })),
    { ordered: false }
  );

  const docs = await Departamento.find({
    codigo: { $in: departamentos.map((departamento) => departamento.codigo) },
  })
    .select('_id codigo')
    .lean();

  const idPorCodigo = new Map(
    docs.map((departamento) => [departamento.codigo, departamento._id])
  );

  const operaciones = [];
  for (const departamento of departamentos) {
    const departamentoId = idPorCodigo.get(departamento.codigo);
    if (!departamentoId) {
      throw new Error(
        `No se encontro el departamento ${departamento.codigo} despues del upsert`
      );
    }

    for (const municipio of departamento.municipios) {
      operaciones.push({
        updateOne: {
          filter: { codigo: municipio.codigo },
          update: {
            $set: {
              nombre: municipio.nombre,
              departamento: departamentoId,
              activo: true,
            },
          },
          upsert: true,
        },
      });
    }
  }

  for (let indice = 0; indice < operaciones.length; indice += TAMANO_LOTE) {
    await Municipio.bulkWrite(operaciones.slice(indice, indice + TAMANO_LOTE), {
      ordered: false,
    });
  }

  const totalDepartamentos = await Departamento.countDocuments({ activo: true });
  const totalMunicipios = await Municipio.countDocuments({ activo: true });

  console.log(
    `[seed] DIVIPOLA: ${totalDepartamentos} departamentos y ${totalMunicipios} municipios activos.`
  );

  return {
    departamentos: totalDepartamentos,
    municipios: totalMunicipios,
  };
}

export { sembrarDivipola };
export default sembrarDivipola;
