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

/**
 * Resuelve códigos DANE a los nombres legibles que sí persiste el perfil del
 * cliente (`ciudad` / `departamento`), que es lo que imprime la cotización.
 *
 * Acepta también los nombres ya escritos a mano (fallback legacy): si no hay
 * código, o el código no existe en el dataset, se conserva lo recibido.
 *
 * @param {{ departamento_codigo?: string, municipio_codigo?: string,
 *           ciudad?: string, departamento?: string }} datos
 * @returns {Promise<{ ciudad: string|null, departamento: string|null }>}
 */
async function resolverUbicacion({
  departamento_codigo,
  municipio_codigo,
  ciudad,
  departamento,
} = {}) {
  const { departamentos, municipiosPorDepartamento } = await cargarDataset();

  let nombreDepartamento = departamento || null;
  let nombreCiudad = ciudad || null;

  const depCodigo = String(departamento_codigo ?? '').trim();
  const munCodigo = String(municipio_codigo ?? '').trim();

  // El municipio manda: si llega, deriva también su departamento.
  if (/^\d{5}$/.test(munCodigo)) {
    const depDelMunicipio = munCodigo.slice(0, 2);
    const municipio = (municipiosPorDepartamento.get(depDelMunicipio) || []).find(
      (m) => m.codigo === munCodigo
    );
    if (municipio) {
      nombreCiudad = municipio.nombre;
      if (!/^\d{2}$/.test(depCodigo)) {
        const dep = departamentos.find((d) => d.codigo === depDelMunicipio);
        if (dep) nombreDepartamento = dep.nombre;
      }
    }
  }

  if (/^\d{2}$/.test(depCodigo)) {
    const dep = departamentos.find((d) => d.codigo === depCodigo);
    if (dep) nombreDepartamento = dep.nombre;
  }

  return { ciudad: nombreCiudad, departamento: nombreDepartamento };
}

/**
 * Valida que los códigos DANE enviados existan en el dataset.
 * Lanza 400 si alguno viene mal formado o no corresponde a una ubicación real.
 */
async function validarCodigos({ departamento_codigo, municipio_codigo } = {}) {
  const depCodigo = String(departamento_codigo ?? '').trim();
  const munCodigo = String(municipio_codigo ?? '').trim();

  if (depCodigo && !/^\d{2}$/.test(depCodigo)) {
    throw ApiError.badRequest('El código de departamento debe tener 2 dígitos (DANE)');
  }
  if (munCodigo && !/^\d{5}$/.test(munCodigo)) {
    throw ApiError.badRequest('El código de municipio debe tener 5 dígitos (DANE)');
  }
  if (depCodigo && munCodigo && !munCodigo.startsWith(depCodigo)) {
    throw ApiError.badRequest(
      'El municipio indicado no pertenece al departamento seleccionado'
    );
  }

  const { departamentos, municipiosPorDepartamento } = await cargarDataset();

  if (depCodigo && !departamentos.some((d) => d.codigo === depCodigo)) {
    throw ApiError.badRequest('El departamento indicado no existe en la DIVIPOLA');
  }

  if (munCodigo) {
    const lista = municipiosPorDepartamento.get(munCodigo.slice(0, 2)) || [];
    if (!lista.some((m) => m.codigo === munCodigo)) {
      throw ApiError.badRequest('El municipio indicado no existe en la DIVIPOLA');
    }
  }
}

/**
 * Normaliza un código DANE a su ancho fijo con ceros a la izquierda.
 * Devuelve `null` cuando no hay valor, para no guardar strings vacíos.
 * @param {unknown} valor
 * @param {number} ancho - 2 para departamento, 5 para municipio.
 * @returns {string|null}
 */
function normalizarCodigo(valor, ancho) {
  const limpio = String(valor ?? '').trim();
  if (!limpio) return null;
  return limpio.padStart(ancho, '0');
}

export {
  listarDepartamentos,
  listarMunicipiosPorDepartamento,
  resolverUbicacion,
  validarCodigos,
  normalizarCodigo,
};
export default {
  listarDepartamentos,
  listarMunicipiosPorDepartamento,
  resolverUbicacion,
  validarCodigos,
  normalizarCodigo,
};
