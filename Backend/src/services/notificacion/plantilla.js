/**
 * Plantilla HTML comun para correos de notificacion.
 *
 * No usa un motor de plantillas: el contenido es corto y controlado. Se
 * escapan los valores dinamicos para no inyectar HTML.
 */

function escapar(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * @param {{ titulo: string, mensaje: string, nombre?: string, accion?: string }} datos
 * @returns {{ html: string, texto: string }}
 */
function construirCorreo({ titulo, mensaje, nombre = 'usuario', accion = null }) {
  const nombreSeguro = escapar(nombre);
  const tituloSeguro = escapar(titulo);
  const mensajeSeguro = escapar(mensaje);
  const accionSegura = accion ? escapar(accion) : null;

  const html = `
    <div style="font-family:Arial,sans-serif;color:#1f2937;line-height:1.5;max-width:600px;margin:0 auto">
      <h2 style="color:#123b5d;margin-bottom:4px">LABFICAT</h2>
      <p style="color:#6b7280;margin-top:0">Laboratorio de alimentos</p>
      <p>Hola ${nombreSeguro},</p>
      <h3 style="color:#123b5d">${tituloSeguro}</h3>
      <p>${mensajeSeguro}</p>
      ${accionSegura ? `<p style="background:#f2f4f7;padding:12px;border-radius:8px">${accionSegura}</p>` : ''}
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0" />
      <p style="font-size:12px;color:#6b7280">
        Este mensaje fue generado automaticamente por LABFICAT. No responda a este correo.
      </p>
    </div>
  `;

  const texto = [
    `Hola ${nombre || 'usuario'},`,
    titulo,
    mensaje,
    accion || '',
    '',
    'LABFICAT - Laboratorio de alimentos',
  ]
    .filter(Boolean)
    .join('\n');

  return { html, texto };
}

/**
 * Arma el objeto que espera config/mailer.enviarCorreo().
 */
function correoParaUsuario({ usuario, titulo, mensaje, accion = null }) {
  const nombre = [usuario?.nombres, usuario?.apellidos]
    .filter(Boolean)
    .join(' ')
    .trim();

  return {
    para: usuario?.correo,
    asunto: `LABFICAT - ${titulo}`,
    ...construirCorreo({ titulo, mensaje, nombre, accion }),
  };
}

export { construirCorreo, correoParaUsuario, escapar };
export default { construirCorreo, correoParaUsuario, escapar };
