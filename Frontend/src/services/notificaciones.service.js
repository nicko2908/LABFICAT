import { get, patch } from "@/services/api.service";

export const listarMias = (params = {}) => get("/notificaciones/mias", { params });
export const resumen = () => get("/notificaciones/resumen");
export const marcarLeida = (id) => patch(`/notificaciones/${id}/leida`);
export const marcarTodasLeidas = () => patch("/notificaciones/marcar-todas-leidas");
