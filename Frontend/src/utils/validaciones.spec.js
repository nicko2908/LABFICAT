import { describe, expect, it } from "vitest";

import { hoyISO, sumarDiasISO } from "./formatDate.js";
import { validarCotizacion } from "./validaciones.js";

const ITEMS_VALIDOS = [
  {
    numero: 1,
    descripcion_muestra: "Agua potable",
    detalle: [{ analisis: "507f1f77bcf86cd799439011", cantidad: 1 }],
  },
];

function erroresFecha(fecha_validez) {
  return validarCotizacion({
    items: ITEMS_VALIDOS,
    observaciones_propuesta: "",
    fecha_validez,
  }).filter((error) => /fecha de validez/i.test(error));
}

describe("validarCotizacion - fecha de validez", () => {
  it("exige la fecha de validez", () => {
    expect(erroresFecha("")).toContain("La fecha de validez es obligatoria");
  });

  it("rechaza una fecha anterior a hoy", () => {
    expect(erroresFecha(sumarDiasISO(-1))).toContain(
      "La fecha de validez no puede ser anterior a hoy"
    );
  });

  it("rechaza una fecha invalida", () => {
    expect(erroresFecha("no-es-fecha")).toContain(
      "La fecha de validez no es válida"
    );
  });

  it("acepta hoy", () => {
    expect(erroresFecha(hoyISO())).toEqual([]);
  });

  it("acepta una fecha futura", () => {
    expect(erroresFecha(sumarDiasISO(10))).toEqual([]);
  });
});
