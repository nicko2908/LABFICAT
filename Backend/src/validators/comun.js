/**
 * Helpers de validacion de entrada compartidos por los validators.
 *
 * Reglas:
 *  - Un campo obligatorio rechaza null, undefined, '' y strings de solo espacios.
 *  - Un campo opcional puede venir ausente o null; si viene con valor, se valida.
 *  - Los errores se acumulan para que el cliente reciba todos los campos
 *    invalidos en una sola respuesta 400.
 *
 * Estas validaciones son de FORMA (tipo, longitud, formato). Las reglas de
 * negocio (unicidad, existencia de referencias, transiciones de estado) siguen
 * viviendo en los services.
 */

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_ID_MONGO = /^[a-f0-9]{24}$/i;
const REGEX_DOCUMENTO = /^\d{6,15}$/;
const REGEX_TELEFONO = /^\d{10}$/;
const REGEX_NOMBRES = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]+$/u;
const REGEX_CODIGO_DEPARTAMENTO = /^\d{2}$/;
const REGEX_CODIGO_MUNICIPIO = /^\d{5}$/;

function estaVacio(valor) {
  return (
    valor === undefined ||
    valor === null ||
    (typeof valor === 'string' && valor.trim() === '')
  );
}

function esObjetoPlano(valor) {
  return (
    valor !== null &&
    typeof valor === 'object' &&
    !Array.isArray(valor) &&
    !(valor instanceof Date)
  );
}

class Validador {
  constructor() {
    this.detalles = [];
  }

  agregar(campo, mensaje) {
    this.detalles.push({ campo, mensaje });
    return false;
  }

  requerido(campo, valor) {
    if (estaVacio(valor)) return this.agregar(campo, 'es obligatorio');
    return true;
  }

  texto(campo, valor, opciones = {}) {
    const {
      requerido = false,
      min = 1,
      max = 255,
      regex = null,
      mensaje = 'tiene un formato invalido',
      trim = true,
    } = opciones;

    if (estaVacio(valor)) {
      return requerido ? this.agregar(campo, 'es obligatorio') : true;
    }
    if (typeof valor !== 'string' && typeof valor !== 'number') {
      return this.agregar(campo, 'debe ser texto');
    }

    const texto = trim ? String(valor).trim() : String(valor);
    if (texto.length < min) {
      return this.agregar(campo, `debe tener al menos ${min} caracteres`);
    }
    if (texto.length > max) {
      return this.agregar(campo, `no puede superar ${max} caracteres`);
    }
    if (regex && !regex.test(texto)) return this.agregar(campo, mensaje);
    return true;
  }

  correo(campo, valor, { requerido = true, max = 100 } = {}) {
    return this.texto(campo, valor, {
      requerido,
      min: 5,
      max,
      regex: REGEX_CORREO,
      mensaje: 'no es un correo electronico valido',
    });
  }

  entero(campo, valor, { requerido = true, min = null, max = null } = {}) {
    if (estaVacio(valor)) {
      return requerido ? this.agregar(campo, 'es obligatorio') : true;
    }

    const numero = Number(valor);
    if (!Number.isInteger(numero)) {
      return this.agregar(campo, 'debe ser un numero entero');
    }
    if (min !== null && numero < min) {
      return this.agregar(campo, `debe ser mayor o igual a ${min}`);
    }
    if (max !== null && numero > max) {
      return this.agregar(campo, `debe ser menor o igual a ${max}`);
    }
    return true;
  }

  numero(campo, valor, { requerido = true, min = null, max = null } = {}) {
    if (estaVacio(valor)) {
      return requerido ? this.agregar(campo, 'es obligatorio') : true;
    }

    const numero = Number(valor);
    if (!Number.isFinite(numero)) {
      return this.agregar(campo, 'debe ser un numero valido');
    }
    if (min !== null && numero < min) {
      return this.agregar(campo, `debe ser mayor o igual a ${min}`);
    }
    if (max !== null && numero > max) {
      return this.agregar(campo, `debe ser menor o igual a ${max}`);
    }
    return true;
  }

  booleano(campo, valor, { requerido = true } = {}) {
    if (valor === undefined || valor === null) {
      return requerido ? this.agregar(campo, 'es obligatorio') : true;
    }
    if (typeof valor !== 'boolean') {
      return this.agregar(campo, 'debe ser true o false');
    }
    return true;
  }

  fecha(campo, valor, { requerido = true } = {}) {
    if (estaVacio(valor)) {
      return requerido ? this.agregar(campo, 'es obligatorio') : true;
    }

    const fecha = valor instanceof Date ? valor : new Date(valor);
    if (Number.isNaN(fecha.getTime())) {
      return this.agregar(campo, 'no es una fecha valida');
    }
    return true;
  }

  idMongo(campo, valor, { requerido = true } = {}) {
    if (estaVacio(valor)) {
      return requerido ? this.agregar(campo, 'es obligatorio') : true;
    }
    if (!REGEX_ID_MONGO.test(String(valor))) {
      return this.agregar(campo, 'no es un identificador valido');
    }
    return true;
  }

  enum(campo, valor, valores, { requerido = true } = {}) {
    if (estaVacio(valor)) {
      return requerido ? this.agregar(campo, 'es obligatorio') : true;
    }
    if (!valores.includes(valor)) {
      return this.agregar(campo, `debe ser uno de: ${valores.join(', ')}`);
    }
    return true;
  }

  arreglo(campo, valor, { requerido = true, min = 0, max = null } = {}) {
    if (valor === undefined || valor === null) {
      return requerido ? this.agregar(campo, 'es obligatorio') : true;
    }
    if (!Array.isArray(valor)) {
      return this.agregar(campo, 'debe ser un arreglo');
    }
    if (valor.length < min) {
      return this.agregar(campo, `debe tener al menos ${min} elemento(s)`);
    }
    if (max !== null && valor.length > max) {
      return this.agregar(campo, `no puede tener mas de ${max} elemento(s)`);
    }
    return true;
  }

  objeto(campo, valor, { requerido = true } = {}) {
    if (valor === undefined || valor === null) {
      return requerido ? this.agregar(campo, 'es obligatorio') : true;
    }
    if (!esObjetoPlano(valor)) {
      return this.agregar(campo, 'debe ser un objeto');
    }
    return true;
  }

  alMenosUno(campos, body = {}) {
    const hay = campos.some((campo) => body[campo] !== undefined);
    if (!hay) {
      this.agregar(
        campos[0] || 'body',
        `debe enviar al menos uno de: ${campos.join(', ')}`
      );
    }
    return hay;
  }

  resultado() {
    return this.detalles;
  }
}

function crearValidador() {
  return new Validador();
}

/**
 * Valida el par departamento_codigo / municipio_codigo.
 *
 * - Si `requerido` es true, ambos son obligatorios.
 * - Si es false, se permite que ambos falten; si viene uno, exige el otro.
 * - Los codigos son strings DANE: 2 y 5 digitos.
 */
function validarParUbicacion(v, body = {}, { requerido = false } = {}) {
  const departamento = body.departamento_codigo;
  const municipio = body.municipio_codigo;
  const depVacio =
    departamento === undefined ||
    departamento === null ||
    String(departamento).trim() === '';
  const munVacio =
    municipio === undefined ||
    municipio === null ||
    String(municipio).trim() === '';

  if (!requerido && depVacio && munVacio) return;

  v.texto('departamento_codigo', departamento, {
    requerido: true,
    regex: REGEX_CODIGO_DEPARTAMENTO,
    mensaje: 'debe tener 2 digitos (codigo DANE)',
  });
  v.texto('municipio_codigo', municipio, {
    requerido: true,
    regex: REGEX_CODIGO_MUNICIPIO,
    mensaje: 'debe tener 5 digitos (codigo DANE)',
  });
}

export {
  crearValidador,
  Validador,
  estaVacio,
  validarParUbicacion,
  REGEX_CORREO,
  REGEX_ID_MONGO,
  REGEX_DOCUMENTO,
  REGEX_TELEFONO,
  REGEX_NOMBRES,
  REGEX_CODIGO_DEPARTAMENTO,
  REGEX_CODIGO_MUNICIPIO,
};

export default {
  crearValidador,
  Validador,
  estaVacio,
  validarParUbicacion,
  REGEX_CORREO,
  REGEX_ID_MONGO,
  REGEX_DOCUMENTO,
  REGEX_TELEFONO,
  REGEX_NOMBRES,
  REGEX_CODIGO_DEPARTAMENTO,
  REGEX_CODIGO_MUNICIPIO,
};
