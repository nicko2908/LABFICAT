/**
 * Validaciones de entrada del modulo: usuarios (solo administrador).
 *
 * Solo se gestionan usuarios de personal: administrador, coordinador y
 * analista. Los clientes se crean por /clientes o por /auth/registro.
 */
import { TIPOS_DOCUMENTO_LISTA, ROLES } from '../config/constants.js';
import {
  crearValidador,
  REGEX_DOCUMENTO,
  REGEX_NOMBRES,
  REGEX_TELEFONO,
} from './comun.js';

const ROLES_PERSONAL = [
  ROLES.ADMINISTRADOR,
  ROLES.COORDINADOR,
  ROLES.ANALISTA,
];

const CAMPOS_ACTUALIZABLES = [
  'nombres',
  'apellidos',
  'tipo_documento',
  'numero_documento',
  'correo',
];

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
  v.enum('rol', body.rol, ROLES_PERSONAL);

  // Si el administrador no define contrasena, el service genera una temporal.
  if (body.contrasena !== undefined) {
    v.texto('contrasena', body.contrasena, {
      requerido: true,
      min: 8,
      max: 128,
      trim: false,
    });
  }

  v.texto('telefono', body.telefono, {
    max: 10,
    regex: REGEX_TELEFONO,
    mensaje: 'debe tener 10 digitos',
  });

  return v.resultado();
}

function actualizar(body = {}) {
  const v = crearValidador();

  if (!v.alMenosUno(CAMPOS_ACTUALIZABLES, body)) return v.resultado();

  if (body.nombres !== undefined) {
    v.texto('nombres', body.nombres, {
      requerido: true,
      max: 100,
      regex: REGEX_NOMBRES,
      mensaje: 'solo admite letras, espacios y tildes',
    });
  }
  if (body.apellidos !== undefined) {
    v.texto('apellidos', body.apellidos, {
      requerido: true,
      max: 100,
      regex: REGEX_NOMBRES,
      mensaje: 'solo admite letras, espacios y tildes',
    });
  }
  if (body.tipo_documento !== undefined) {
    v.enum('tipo_documento', body.tipo_documento, TIPOS_DOCUMENTO_LISTA);
  }
  if (body.numero_documento !== undefined) {
    v.texto('numero_documento', body.numero_documento, {
      requerido: true,
      regex: REGEX_DOCUMENTO,
      mensaje: 'debe tener entre 6 y 15 digitos',
    });
  }
  if (body.correo !== undefined) {
    v.correo('correo', body.correo, { requerido: true, max: 100 });
  }

  return v.resultado();
}

function cambiarEstado(body = {}) {
  const v = crearValidador();
  v.booleano('activo', body.activo, { requerido: true });
  return v.resultado();
}

function cambiarRol(body = {}) {
  const v = crearValidador();
  v.enum('rol', body.rol, ROLES_PERSONAL);
  return v.resultado();
}

function resetContrasena(body = {}) {
  const v = crearValidador();
  if (body.contrasena !== undefined) {
    v.texto('contrasena', body.contrasena, {
      requerido: true,
      min: 8,
      max: 128,
      trim: false,
    });
  }
  return v.resultado();
}

export {
  crear,
  actualizar,
  cambiarEstado,
  cambiarRol,
  resetContrasena,
  ROLES_PERSONAL,
  CAMPOS_ACTUALIZABLES,
};
export default {
  crear,
  actualizar,
  cambiarEstado,
  cambiarRol,
  resetContrasena,
  ROLES_PERSONAL,
  CAMPOS_ACTUALIZABLES,
};
