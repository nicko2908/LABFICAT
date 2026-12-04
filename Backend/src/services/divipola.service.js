/**
 * Service del módulo: DIVIPOLA (capa B de MVC).
 *
 * Departamentos y municipios de Colombia con la codificación oficial del DANE.
 * Es un dataset estático (no cambia en runtime), por eso se sirve desde
 * src/data/divipola.json y se cachea en memoria al primer uso.
 *
 * Los códigos DANE se manejan como STRING para conservar los ceros a la
 * izquierda: departamentos de 2 dígitos ("05" Antioquia) y municipios de 5
 * dígitos ("05001" Medellín).
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ApiError from '../utils/ApiError.js';

const RUTA_DATASET = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'data',
  'divipola.json'
);

let cache = null;

async function cargarDataset() {
  if (cache) return cache;

  const contenido = await readFile(RUTA_DATASET, 'utf8');
  const dataset = JSON.parse(contenido);

  // Índice O(1) de municipios por código de departamento.
  const municipiosPorDepartamento = new Map();
  for (const municipio of dataset.municipios) {
    const lista = municipiosPorDepartamento.get(municipio.departamento_codigo);
    if (lista) lista.push(municipio);
    else municipiosPorDepartamento.set(municipio.departamento_codigo, [municipio]);
  }

  cache = { departamentos: dataset.departamentos, municipiosPorDepartamento };
  return cache;
}

/** GET /catalogos/departamentos — los 33 departamentos. */
async function listarDepartamentos() {
  const { departamentos } = await cargarDataset();
  return departamentos;
}

/**
 * GET /catalogos/departamentos/:codigo/municipios — municipios del departamento.
 * Incluye municipios (tipo "municipio") y áreas no municipalizadas del DANE.
 */
async function listarMunicipiosPorDepartamento(codigo) {
  const valor = String(codigo ?? '').trim();
  if (!/^\d{2}$/.test(valor)) {
    throw ApiError.badRequest('El código de departamento debe tener 2 dígitos (DANE)');
  }

  const { departamentos, municipiosPorDepartamento } = await cargarDataset();
  if (!departamentos.some((d) => d.codigo === valor)) {
    throw ApiError.notFound('Departamento no encontrado');
  }

  return municipiosPorDepartamento.get(valor) ?? [];
}

export { listarDepartamentos, listarMunicipiosPorDepartamento };
export default { listarDepartamentos, listarMunicipiosPorDepartamento };
