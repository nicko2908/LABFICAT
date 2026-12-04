import { ESTADO_SOLICITUD } from "./estados";

/**
 * Pasos del flujo de una solicitud. Se usa en el panel de control y en las
 * tarjetas de seguimiento para no duplicar la misma máquina de estados.
 */
export const PASOS_SOLICITUD = [
  { clave: ESTADO_SOLICITUD.REGISTRADA, etiqueta: "Registrada" },
  { clave: ESTADO_SOLICITUD.COTIZADA, etiqueta: "Cotizada" },
  { clave: ESTADO_SOLICITUD.ACEPTADA, etiqueta: "Aceptada" },
  { clave: ESTADO_SOLICITUD.PAGO_PENDIENTE_VERIFICACION, etiqueta: "Pago" },
  { clave: ESTADO_SOLICITUD.PAGO_APROBADO, etiqueta: "Pago aprobado" },
  { clave: ESTADO_SOLICITUD.EN_ANALISIS, etiqueta: "En análisis" },
  { clave: ESTADO_SOLICITUD.INFORME_LISTO, etiqueta: "Informe listo" },
  { clave: ESTADO_SOLICITUD.FINALIZADA, etiqueta: "Finalizada" },
];

const INDICE_ESTADO_SOLICITUD = {
  [ESTADO_SOLICITUD.REGISTRADA]: 0,
  [ESTADO_SOLICITUD.COTIZADA]: 1,
  [ESTADO_SOLICITUD.ACEPTADA]: 2,
  [ESTADO_SOLICITUD.PAGO_PENDIENTE_VERIFICACION]: 3,
  [ESTADO_SOLICITUD.PAGO_APROBADO]: 4,
  [ESTADO_SOLICITUD.EN_ANALISIS]: 5,
  [ESTADO_SOLICITUD.INFORME_LISTO]: 6,
  [ESTADO_SOLICITUD.FINALIZADA]: 7,
  [ESTADO_SOLICITUD.CERRADA]: 7,
  [ESTADO_SOLICITUD.PAGO_RECHAZADO]: 3,
  [ESTADO_SOLICITUD.DESISTIDA]: 2,
};

/**
 * Convierte el estado de la solicitud en pasos para `LineaPasos`.
 * @param {string} estado
 * @returns {Array<{etiqueta: string, estado: string}>}
 */
export function pasosSolicitud(estado) {
  const indice = INDICE_ESTADO_SOLICITUD[estado] ?? 0;
  const esRechazo = estado === ESTADO_SOLICITUD.PAGO_RECHAZADO;
  const esDesistida = estado === ESTADO_SOLICITUD.DESISTIDA;
  const esFinal =
    estado === ESTADO_SOLICITUD.FINALIZADA ||
    estado === ESTADO_SOLICITUD.CERRADA;

  const pasos = PASOS_SOLICITUD.map((paso, i) => {
    let etiqueta = paso.etiqueta;
    let estadoPaso =
      i < indice ? "completado" : i === indice ? "actual" : "pendiente";

    if (i === indice && esRechazo) {
      etiqueta = "Pago rechazado";
      estadoPaso = "error";
    }

    if (i === indice && esDesistida) {
      etiqueta = "Desistida";
      estadoPaso = "error";
    }

    return { etiqueta, estado: estadoPaso };
  });

  if (estado === ESTADO_SOLICITUD.CERRADA) {
    pasos[pasos.length - 1].etiqueta = "Cerrada";
  }

  if (esFinal) {
    return pasos.map((paso) => ({ ...paso, estado: "completado" }));
  }

  if (esDesistida) {
    return pasos.slice(0, indice + 1);
  }

  return pasos;
}
