/**
 * Validaciones de entrada del modulo: clientes.
 *
 * El coordinador registra clientes (prospectos) y actualiza su perfil.
 * La unicidad de correo/documento/NIT y la existencia de la tipologia se
 * validan en cliente.service.
 */
import { TIPOS_DOCUMENTO_LISTA } from '../config/constants.js';
import {
  crearValidador,
  validarParUbicacion,
  REGEX_DOCUMENTO,
  REGEX_NOMBRES,
  REGEX_TELEFONO,
} from './comun.js';

const CAMPOS_ACTUALIZABLES = [
  'telefono',
  'razon_social',
  'nit',
  'tipologia',
  'direccion',
  'ciudad',
  'departamento',
  'departamento_codigo',
  'municipio_codigo',
  'cargo',
  'persona_contacto',
];

function validarPerfil(v, body) {
  v.texto('telefono', body.telefono, {
    max: 10,
    regex: REGEX_TELEFONO,
    mensaje: 'debe tener 10 digitos',
  });
  v.texto('razon_social', body.razon_social, { max: 100 });
  v.texto('nit', body.nit, { max: 20 });
  v.texto('direccion', body.direccion, { max: 200 });
  v.texto('ciudad', body.ciudad, { max: 100 });
  v.texto('departamento', body.departamento, { max: 100 });
  v.texto('cargo', body.cargo, { max: 100 });
  v.texto('persona_contacto', body.persona_contacto, { max: 150 });
}

function crear(body = {}) {
  const v = crearValidador();

  v.texto('nombres', body.nombres, {
    requerido: true,
    max: 100,
    regex: REGEX_NOMBRES,
    mensaje: 'solo admite letras, espacios y tildes',
  });
  v.texto('apellidos', body.apellidos, {
    requerido: true,
    max: 100,
    regex: REGEX_NOMBRES,
    mensaje: 'solo admite letras, espacios y tildes',
  });
  v.enum('tipo_documento', body.tipo_documento, TIPOS_DOCUMENTO_LISTA);
  v.texto('numero_documento', body.numero_documento, {
    requerido: true,
    regex: REGEX_DOCUMENTO,
    mensaje: 'debe tener entre 6 y 15 digitos',
  });
  v.correo('correo', body.correo, { requerido: true, max: 100 });

  // La tipologia es opcional para el registro por tercero: si falta, el
  // service asigna "Persona natural". Si viene, debe ser un ObjectId.
  if (body.tipologia !== undefined && body.tipologia !== null) {
    v.idMongo('tipologia', body.tipologia, { requerido: true });
  }

  validarPerfil(v, body);
  validarParUbicacion(v, body, { requerido: false });

  return v.resultado();
}

function actualizar(body = {}) {
  const v = crearValidador();

  if (!v.alMenosUno(CAMPOS_ACTUALIZABLES, body)) return v.resultado();

  if (body.tipologia !== undefined) {
    v.idMongo('tipologia', body.tipologia, { requerido: true });
  }

  validarPerfil(v, body);
  validarParUbicacion(v, body, { requerido: false });

  return v.resultado();
}

export { crear, actualizar, CAMPOS_ACTUALIZABLES };
export default { crear, actualizar, CAMPOS_ACTUALIZABLES };
