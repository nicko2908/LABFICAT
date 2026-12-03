/**
 * Validaciones de entrada del modulo: catalogos.
 */
import { crearValidador } from './comun.js';

const ESTADOS_FISICOS = ['SOLIDO', 'LIQUIDO'];
const UNIDADES_CANTIDAD = ['ml', 'gr'];

function textoCatalogo(v, body, { nombreRequerido = false } = {}) {
  v.texto('nombre', body.nombre, {
    requerido: nombreRequerido,
    max: 100,
  });
  v.texto('descripcion', body.descripcion, { max: 200 });
}

function tipologiaCrear(body = {}) {
  const v = crearValidador();
  textoCatalogo(v, body, { nombreRequerido: true });
  return v.resultado();
}

function tipologiaActualizar(body = {}) {
  const v = crearValidador();
  if (!v.alMenosUno(['nombre', 'descripcion'], body)) return v.resultado();
  textoCatalogo(v, body);
  return v.resultado();
}

function tipoMuestraCrear(body = {}) {
  const v = crearValidador();
  v.texto('nombre', body.nombre, { requerido: true, max: 100 });
  v.enum('estado_fisico', body.estado_fisico, ESTADOS_FISICOS);
  return v.resultado();
}

function tipoMuestraActualizar(body = {}) {
  const v = crearValidador();
  if (!v.alMenosUno(['nombre', 'estado_fisico'], body)) return v.resultado();
  if (body.nombre !== undefined) {
    v.texto('nombre', body.nombre, { requerido: true, max: 100 });
  }
  if (body.estado_fisico !== undefined) {
    v.enum('estado_fisico', body.estado_fisico, ESTADOS_FISICOS);
  }
  return v.resultado();
}

function parametroCrear(body = {}) {
  const v = crearValidador();
  v.texto('nombre', body.nombre, { requerido: true, max: 100 });
  v.texto('unidad_medida', body.unidad_medida, { max: 100 });
  return v.resultado();
}

function parametroActualizar(body = {}) {
  const v = crearValidador();
  if (!v.alMenosUno(['nombre', 'unidad_medida'], body)) return v.resultado();
  if (body.nombre !== undefined) {
    v.texto('nombre', body.nombre, { requerido: true, max: 100 });
  }
  if (body.unidad_medida !== undefined) {
    v.texto('unidad_medida', body.unidad_medida, { max: 100 });
  }
  return v.resultado();
}

function etapaCrear(body = {}) {
  const v = crearValidador();
  v.texto('nombre', body.nombre, { requerido: true, max: 100 });
  v.entero('orden', body.orden, { requerido: true, min: 1 });
  return v.resultado();
}

function etapaActualizar(body = {}) {
  const v = crearValidador();
  if (!v.alMenosUno(['nombre', 'orden'], body)) return v.resultado();
  if (body.nombre !== undefined) {
    v.texto('nombre', body.nombre, { requerido: true, max: 100 });
  }
  if (body.orden !== undefined) {
    v.entero('orden', body.orden, { requerido: true, min: 1 });
  }
  return v.resultado();
}

function analisisCrear(body = {}) {
  const v = crearValidador();
  v.texto('nombre', body.nombre, { requerido: true, max: 100 });
  v.numero('tarifa_externo', body.tarifa_externo, { requerido: true, min: 0 });
  v.entero('codigo', body.codigo, { requerido: false, min: 1 });
  v.texto('descripcion', body.descripcion, { max: 200 });
  v.texto('unidades', body.unidades, { max: 50 });
  v.texto('metodo', body.metodo, { max: 200 });
  v.texto('tecnica', body.tecnica, { max: 200 });
  v.booleano('acreditado', body.acreditado, { requerido: false });
  v.numero('cantidad_minima', body.cantidad_minima, {
    requerido: false,
    min: 0,
  });
  v.enum('unidad_cantidad', body.unidad_cantidad, UNIDADES_CANTIDAD, {
    requerido: false,
  });
  v.arreglo('parametros', body.parametros, { requerido: false });
  v.arreglo('tipos_muestra', body.tipos_muestra, { requerido: false });
  return v.resultado();
}

function analisisActualizar(body = {}) {
  const v = crearValidador();
  if (
    !v.alMenosUno(
      [
        'codigo',
        'nombre',
        'descripcion',
        'unidades',
        'metodo',
        'tecnica',
        'acreditado',
        'tarifa_externo',
        'cantidad_minima',
        'unidad_cantidad',
        'parametros',
        'tipos_muestra',
      ],
      body
    )
  ) {
    return v.resultado();
  }

  if (body.nombre !== undefined) {
    v.texto('nombre', body.nombre, { requerido: true, max: 100 });
  }
  v.numero('tarifa_externo', body.tarifa_externo, { requerido: false, min: 0 });
  v.entero('codigo', body.codigo, { requerido: false, min: 1 });
  v.texto('descripcion', body.descripcion, { max: 200 });
  v.texto('unidades', body.unidades, { max: 50 });
  v.texto('metodo', body.metodo, { max: 200 });
  v.texto('tecnica', body.tecnica, { max: 200 });
  v.booleano('acreditado', body.acreditado, { requerido: false });
  v.numero('cantidad_minima', body.cantidad_minima, {
    requerido: false,
    min: 0,
  });
  v.enum('unidad_cantidad', body.unidad_cantidad, UNIDADES_CANTIDAD, {
    requerido: false,
  });
  v.arreglo('parametros', body.parametros, { requerido: false });
  v.arreglo('tipos_muestra', body.tipos_muestra, { requerido: false });
  return v.resultado();
}

function estado(body = {}) {
  const v = crearValidador();
  v.booleano('activo', body.activo, { requerido: true });
  return v.resultado();
}

function configuracion(body = {}) {
  const v = crearValidador();
  if (body.valor === undefined || body.valor === null || String(body.valor).trim() === '') {
    v.agregar('valor', 'es obligatorio');
  }
  v.texto('descripcion', body.descripcion, { max: 200 });
  return v.resultado();
}

export {
  tipologiaCrear,
  tipologiaActualizar,
  tipoMuestraCrear,
  tipoMuestraActualizar,
  parametroCrear,
  parametroActualizar,
  etapaCrear,
  etapaActualizar,
  analisisCrear,
  analisisActualizar,
  estado,
  configuracion,
};
export default {
  tipologiaCrear,
  tipologiaActualizar,
  tipoMuestraCrear,
  tipoMuestraActualizar,
  parametroCrear,
  parametroActualizar,
  etapaCrear,
  etapaActualizar,
  analisisCrear,
  analisisActualizar,
  estado,
  configuracion,
};
