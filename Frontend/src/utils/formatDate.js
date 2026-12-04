export function formatDate(fecha) {
  if (!fecha) return "-";

  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return "-";

  return d.toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateTime(fecha) {
  if (!fecha) return "-";

  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return "-";

  return d.toLocaleString("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateInput(fecha) {
  if (!fecha) return "";

  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return "";

  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

// ---------------------------------------------------------------------------
// Fecha de validez de cotización (fecha sin hora, zona del negocio)
// ---------------------------------------------------------------------------

const ZONA_NEGOCIO = "America/Bogota";

function fechaISOEnZona(fecha, timeZone) {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(fecha);

  const valores = {};
  for (const parte of partes) {
    if (parte.type !== "literal") valores[parte.type] = parte.value;
  }
  return `${valores.year}-${valores.month}-${valores.day}`;
}

/** Fecha de hoy en la zona del negocio (YYYY-MM-DD). */
export function hoyISO() {
  return fechaISOEnZona(new Date(), ZONA_NEGOCIO);
}

/** Suma días y devuelve YYYY-MM-DD en la zona del negocio. */
export function sumarDiasISO(dias, base = new Date()) {
  const fecha = new Date(base);
  fecha.setUTCDate(fecha.getUTCDate() + Number(dias));
  return fechaISOEnZona(fecha, ZONA_NEGOCIO);
}

/** Normaliza un valor de fecha a YYYY-MM-DD sin hora. */
export function fechaISODeValor(valor) {
  if (valor === undefined || valor === null || valor === "") return null;

  if (typeof valor === "string") {
    const coincidencia = valor.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (coincidencia) return coincidencia[1];
  }

  const fecha = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(fecha.getTime())) return null;

  // fecha_validez se guarda a medianoche UTC: se compara por su fecha UTC.
  return fechaISOEnZona(fecha, "UTC");
}

/** Vigencia por defecto de una cotización. */
export function fechaValidezPorDefecto(dias = 10) {
  return sumarDiasISO(dias);
}

/** true si la fecha es hoy o futura; los valores vacíos se consideran válidos. */
export function fechaValidezNoPasada(valor) {
  if (!valor) return true;
  const iso = fechaISODeValor(valor);
  if (!iso) return false;
  return iso >= hoyISO();
}

/** Formatea una fecha de validez como DD/MM/AAAA. */
export function formatFechaValidez(valor) {
  const iso = fechaISODeValor(valor);
  if (!iso) return "";
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${iso}T00:00:00.000Z`));
}
