/**
 * Validaciones de entrada del modulo: auth.
 *
 * Refleja las restricciones de RF-01 / RF-02 / RF-27. No duplica reglas de
 * negocio: la unicidad de correo/documento y la existencia de la tipologia
 * se siguen validando en auth.service.
 */
import { TIPOS_DOCUMENTO_LISTA } from '../config/constants.js';
import {
  crearValidador,
  validarParUbicacion,
  REGEX_DOCUMENTO,
  REGEX_NOMBRES,
  REGEX_TELEFONO,
} from './comun.js';

function registro(body = {}) {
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
  v.texto('contrasena', body.contrasena, {
    requerido: true,
    min: 8,
    max: 128,
    trim: false,
  });
  v.idMongo('tipologia', body.tipologia, { requerido: true });

  // Datos opcionales del perfil de cliente.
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
  validarParUbicacion(v, body, { requerido: false });

  v.booleano('acepta_tratamiento_datos', body.acepta_tratamiento_datos, {
    requerido: true,
  });
  if (body.acepta_tratamiento_datos !== true) {
    v.agregar(
      'acepta_tratamiento_datos',
      'debe aceptar el tratamiento de datos (Ley 1581)'
    );
  }

  return v.resultado();
}

function login(body = {}) {
  const v = crearValidador();
  v.correo('correo', body.correo, { requerido: true, max: 100 });
  v.texto('contrasena', body.contrasena, { requerido: true, min: 1, max: 128 });
  return v.resultado();
}

function cambioContrasena(body = {}) {
  const v = crearValidador();
  v.texto('actual', body.actual, { requerido: true, min: 1, max: 128 });
  v.texto('nueva', body.nueva, {
    requerido: true,
    min: 8,
    max: 128,
    trim: false,
  });
  return v.resultado();
}

function solicitarRecuperacion(body = {}) {
  const v = crearValidador();
  v.correo('correo', body.correo, { requerido: true, max: 100 });
  return v.resultado();
}

function consumirRecuperacion(body = {}) {
  const v = crearValidador();

  // `codigo` es el campo nuevo (6-8 digitos). `token` se conserva para
  // compatibilidad con el frontend y los registros legados.
  if (body.codigo !== undefined) {
    v.texto('codigo', body.codigo, {
      requerido: true,
      regex: /^\d{6,8}$/,
      mensaje: 'debe tener entre 6 y 8 digitos',
    });
  } else {
    v.texto('token', body.token, { requerido: true, max: 64 });
  }

  // El correo es opcional; cuando se envia permite contar intentos por
  // usuario. Sin correo se conserva el flujo legado por hash.
  v.correo('correo', body.correo, { requerido: false, max: 100 });
  v.texto('nueva', body.nueva, {
    requerido: true,
    min: 8,
    max: 128,
    trim: false,
  });

  return v.resultado();
}

export {
  registro,
  login,
  cambioContrasena,
  solicitarRecuperacion,
  consumirRecuperacion,
};

export default {
  registro,
  login,
  cambioContrasena,
  solicitarRecuperacion,
  consumirRecuperacion,
};
