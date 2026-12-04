/**
 * Utilidades de fecha del negocio.
 *
 * `fecha_validez` se maneja como una fecha sin hora: se guarda a medianoche UTC
 * y se compara/representa por su componente UTC para evitar corrimientos por
 * zona horaria. El "hoy" del negocio se calcula en America/Bogota.
 */

const ZONA_NEGOCIO = 'America/Bogota';

/**
 * Devuelve una fecha en formato YYYY-MM-DD dentro de la zona indicada.
 * @param {Date} fecha
 * @param {string} timeZone
 * @returns {string}
 */
function fechaISOEnZona(fecha, timeZone) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(fecha);

  const valores = {};
  for (const parte of partes) {
    if (parte.type !== 'literal') valores[parte.type] = parte.value;
  }
  return `${valores.year}-${valores.month}-${valores.day}`;
}

/** Fecha de hoy en la zona del negocio (YYYY-MM-DD). */
function hoyISO() {
  return fechaISOEnZona(new Date(), ZONA_NEGOCIO);
}

/**
 * Suma días a una fecha y devuelve el resultado como YYYY-MM-DD en la zona
 * del negocio. Se usa para calcular la vigencia por defecto de una cotización.
 * @param {number} dias
 * @param {Date} [base]
 * @returns {string}
 */
function sumarDiasISO(dias, base = new Date()) {
  const fecha = new Date(base);
  fecha.setUTCDate(fecha.getUTCDate() + Number(dias));
  return fechaISOEnZona(fecha, ZONA_NEGOCIO);
}

/**
 * Normaliza un valor de fecha a YYYY-MM-DD sin hora.
 * Acepta strings ISO, Date o valores ya date-only.
 * @param {unknown} valor
 * @returns {string|null}
 */
function fechaISODeValor(valor) {
  if (valor === undefined || valor === null || valor === '') return null;

  if (typeof valor === 'string') {
    const coincidencia = valor.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (coincidencia) return coincidencia[1];
  }

  const fecha = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(fecha.getTime())) return null;

  // fecha_validez se guarda a medianoche UTC; su componente UTC es la fecha
  // que el usuario eligió, sin importar la zona horaria del servidor.
  return fechaISOEnZona(fecha, 'UTC');
}

/** Convierte un YYYY-MM-DD a Date a medianoche UTC. */
function fechaValidezDesdeISO(iso) {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** Fecha de validez por defecto: hoy + N días. */
function fechaValidezPorDefecto(dias = 10) {
  return sumarDiasISO(dias);
}

/** true si la fecha de validez ya pasó respecto al hoy del negocio. */
function esFechaValidezVencida(valor) {
  const iso = fechaISODeValor(valor);
  return Boolean(iso && iso < hoyISO());
}

export {
  ZONA_NEGOCIO,
  fechaISOEnZona,
  hoyISO,
  sumarDiasISO,
  fechaISODeValor,
  fechaValidezDesdeISO,
  fechaValidezPorDefecto,
  esFechaValidezVencida,
};

export default {
  ZONA_NEGOCIO,
  fechaISOEnZona,
  hoyISO,
  sumarDiasISO,
  fechaISODeValor,
  fechaValidezDesdeISO,
  fechaValidezPorDefecto,
  esFechaValidezVencida,
};
