/**
 * Helpers de presentación para solicitudes.
 * No contienen lógica de negocio: solo normalizan datos que vienen de la API.
 */

export function nombreClienteSolicitud(solicitud) {
  const cliente = solicitud?.cliente;
  if (!cliente) return "Cliente registrado";

  const nombre = [cliente.usuario?.nombres, cliente.usuario?.apellidos]
    .filter(Boolean)
    .join(" ")
    .trim();

  return cliente.razon_social || nombre || cliente.nit || "Cliente registrado";
}

export function tipoClienteSolicitud(solicitud) {
  const tipo = solicitud?.cliente?.tipo_cliente;
  if (tipo === "INTERNO") return "Interno";
  if (tipo === "EXTERNO") return "Externo";
  return "-";
}

export function ensayosSolicitud(solicitud) {
  return Array.isArray(solicitud?.analisis) ? solicitud.analisis : [];
}
