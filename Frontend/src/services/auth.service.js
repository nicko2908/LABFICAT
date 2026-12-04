import { get, patch, post } from "./api.service";

export const login = (credenciales) => post("/auth/login", credenciales);

export const registrar = (datos) => post("/auth/registro", datos);

export const obtenerPerfil = () => get("/auth/perfil");

export const cambiarContrasena = (datos) => patch("/auth/contrasena", datos);

/**
 * Solicita recuperación de contraseña. El backend genera un código de 6 dígitos
 * y lo envía al correo del usuario. La respuesta NO incluye el código.
 * Endpoint: POST /auditoria/recuperacion/solicitar (público, sin auth)
 * @param {string} correo - Correo del usuario
 */
export const solicitarRecuperacion = (correo) =>
  post("/auditoria/recuperacion/solicitar", { correo });

/**
 * Consume el código de recuperación para restablecer la contraseña.
 * Acepta `codigo` (6-8 dígitos, preferido) o `token` (legacy).
 * Endpoint: POST /auditoria/recuperacion/consumir (público, sin auth)
 * @param {object} datos - { codigo: string, nueva: string, correo?: string }
 */
export const consumirRecuperacion = (datos) =>
  post("/auditoria/recuperacion/consumir", datos);
