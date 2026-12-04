/**
 * Util: resolucion y validación de tipologías (RF-01 / cotización).
 *
 * El catálogo vigente tiene 16 categorias comerciales. Las 4 marcadas con
 * es_interno=true son clientes internos (tarifa 0); el resto son externos.
 *
 * Politica de registro:
 *  - Autorregistro (auth.registrar): la tipología es OBLIGATORIA.
 *  - Registro por tercero (clientes.crear): si no se conoce, se asigna
 *    "Persona natural" (externa).
 *  - Actualización: nunca se acepta null/vacío.
 */
import ApiError from './ApiError.js';
import TipologiaPoblacional from '../models/clientes/TipologiaPoblacional.js';
import { TIPOLOGIA_CODIGO, TIPO_CLIENTE } from '../config/constants.js';

async function buscarTipologiaPorId(id) {
  try {
    return await TipologiaPoblacional.findById(id);
  } catch (err) {
    if (err && err.name === 'CastError') {
      throw ApiError.badRequest('El identificador de tipología no es válido');
    }
    throw err;
  }
}

/**
 * Determina INTERNO/EXTERNO a partir de la tipología. No usa el correo.
 *
 * @param {{ es_interno?: boolean }|null|undefined} tipología
 * @returns {'INTERNO'|'EXTERNO'}
 */
function tipoClienteDeTipologia(tipologia) {
  return tipologia && tipologia.es_interno
    ? TIPO_CLIENTE.INTERNO
    : TIPO_CLIENTE.EXTERNO;
}

/**
 * Devuelve el documento de tipología solicitado.
 *
 * @param {unknown} valor ObjectId recibido en el body.
 * @param {{ obligatoria?: boolean }} [opciones]
 *   obligatoria=true  -> si falta, responde 400.
 *   obligatoria=false -> si falta, usa "Persona natural".
 * @returns {Promise<import('mongoose').Document>}
 */
async function resolverTipologia(valor, { obligatoria = true } = {}) {
  const falta = valor === undefined || valor === null || String(valor).trim() === '';

  if (falta) {
    if (obligatoria) {
      throw ApiError.badRequest('tipología es obligatoria');
    }

    const personaNatural = await TipologiaPoblacional.findOne({
      codigo: TIPOLOGIA_CODIGO.PERSONA_NATURAL,
      activo: true,
    });

    if (!personaNatural) {
      throw new ApiError(
        500,
        'La tipología PERSONA NATURAL no está sembrada. Ejecute npm run seed o la migracion de catálogos'
      );
    }

    return personaNatural;
  }

  const doc = await buscarTipologiaPorId(valor);
  if (!doc) throw ApiError.badRequest('La tipología indicada no existe');
  if (!doc.activo) throw ApiError.badRequest('La tipología indicada está inactiva');

  return doc;
}

export { resolverTipologia, tipoClienteDeTipologia };
export default { resolverTipologia, tipoClienteDeTipologia };
