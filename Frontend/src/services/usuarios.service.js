import { post } from "./api.service";

export const crearCoordinador = (datos) => post("/usuarios/coordinadores", datos);
