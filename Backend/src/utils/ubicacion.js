/**
 * Util: resolucion de la ubicacion geografica (DIVIPOLA / DANE).
 *
 * Reglas:
 *  - Los codigos son strings: departamento de 2 digitos, municipio de 5.
 *  - Si se envia uno, se exige el otro.
 *  - El municipio debe pertenecer al departamento.
 *  - Los nombres se derivan del catalogo; no se confia en el texto del body.
 */
import ApiError from './ApiError.js';
import Departamento from '../models/clientes/Departamento.js';
import Municipio from '../models/clientes/Municipio.js';

const REGEX_DEPARTAMENTO = /^\d{2}$/;
const REGEX_MUNICIPIO = /^\d{5}$/;

function limpiarCodigo(valor) {
  if (valor === undefined || valor === null) return null;
  const texto = String(valor).trim();
  return texto === '' ? null : texto;
}

function tieneCodigosUbicacion(body = {}) {
  return body.departamento_codigo !== undefined || body.municipio_codigo !== undefined;
}

/**
 * @param {{
 *   departamentoCodigo?: unknown,
 *   municipioCodigo?: unknown,
 *   session?: import('mongoose').ClientSession|null,
 *   requerido?: boolean,
 * }} params
 * @returns {Promise<{
 *   departamento_codigo: string|null,
 *   municipio_codigo: string|null,
 *   departamento: string|null,
 *   municipio: string|null,
 * }>}
 */
async function resolverUbicacion({
  departamentoCodigo,
  municipioCodigo,
  session = null,
  requerido = false,
} = {}) {
  const depCodigo = limpiarCodigo(departamentoCodigo);
  const munCodigo = limpiarCodigo(municipioCodigo);

  if (!depCodigo && !munCodigo) {
    if (requerido) {
      throw ApiError.badRequest(
        'departamento_codigo y municipio_codigo son obligatorios'
      );
    }
    return {
      departamento_codigo: null,
      municipio_codigo: null,
      departamento: null,
      municipio: null,
    };
  }

  if (!depCodigo || !munCodigo) {
    throw ApiError.badRequest(
      'Debe indicar departamento_codigo y municipio_codigo juntos'
    );
  }

  if (!REGEX_DEPARTAMENTO.test(depCodigo)) {
    throw ApiError.badRequest(
      'El codigo DANE del departamento debe tener 2 digitos'
    );
  }
  if (!REGEX_MUNICIPIO.test(munCodigo)) {
    throw ApiError.badRequest(
      'El codigo DANE del municipio debe tener 5 digitos'
    );
  }

  const consultaDepartamento = Departamento.findOne({
    codigo: depCodigo,
    activo: true,
  });
  if (session) consultaDepartamento.session(session);
  const departamento = await consultaDepartamento;

  if (!departamento) {
    throw ApiError.badRequest('El departamento indicado no existe');
  }

  const consultaMunicipio = Municipio.findOne({
    codigo: munCodigo,
    departamento: departamento._id,
    activo: true,
  });
  if (session) consultaMunicipio.session(session);
  const municipio = await consultaMunicipio;

  if (!municipio) {
    throw ApiError.badRequest(
      'El municipio indicado no pertenece al departamento seleccionado'
    );
  }

  return {
    departamento_codigo: departamento.codigo,
    municipio_codigo: municipio.codigo,
    departamento: departamento.nombre,
    municipio: municipio.nombre,
  };
}

/**
 * Resuelve la ubicacion a partir de un body que use las claves estandar
 * `departamento_codigo` y `municipio_codigo`.
 */
function resolverUbicacionDesdeBody(body = {}, opciones = {}) {
  return resolverUbicacion({
    departamentoCodigo: body.departamento_codigo,
    municipioCodigo: body.municipio_codigo,
    ...opciones,
  });
}

export {
  resolverUbicacion,
  resolverUbicacionDesdeBody,
  tieneCodigosUbicacion,
  limpiarCodigo,
  REGEX_DEPARTAMENTO,
  REGEX_MUNICIPIO,
};
export default {
  resolverUbicacion,
  resolverUbicacionDesdeBody,
  tieneCodigosUbicacion,
  limpiarCodigo,
  REGEX_DEPARTAMENTO,
  REGEX_MUNICIPIO,
};
