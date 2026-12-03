# Roles y permisos

LABFICAT maneja cuatro roles. El rol se guarda en `Usuario.rol` y el JWT incluye
el nombre del rol para autorizar cada petición.

## Resumen

| Rol | Alcance |
|---|---|
| `cliente` | Su propia cuenta, solicitudes, cotizaciones, cupones, pagos, muestras, informes y encuestas |
| `analista` | Muestras asignadas, órdenes, resultados y consulta de encuestas |
| `coordinador` | Operación completa del laboratorio, sin gestión de usuarios |
| `administrador` | Todo lo del coordinador + usuarios, roles y configuración global |

El `administrador` hereda automáticamente los permisos del `coordinador`. En las
rutas se logra con `permitir('coordinador')`, que también acepta al
administrador.

## Coordinador

Es el responsable operativo del laboratorio. Puede:

- Gestionar clientes y tipologías.
- Gestionar el catálogo: tipos de muestra, parámetros, etapas y análisis.
- Gestionar solicitudes, cotizaciones y versiones.
- Generar cupones y validar pagos.
- Recibir muestras, asignar prioridad y generar rótulos.
- Consultar órdenes, validar resultados y repetir análisis.
- Generar y enviar informes.
- Consultar encuestas, reclamaciones, reportes y auditoría.
- Parametrizar la configuración operativa del sistema.

No puede:

- Crear, editar, activar/desactivar o cambiar el rol de usuarios.
- Resetear contraseñas de otros usuarios.
- Cambiar su propio rol.
- Desactivar al último administrador.

## Administrador

Puede todo lo del coordinador y además:

- Listar y crear administradores, coordinadores y analistas.
- Editar datos de identidad del personal.
- Cambiar el rol de otro usuario.
- Activar o desactivar usuarios.
- Asignar contraseñas temporales.
- Ver la auditoría completa.

Reglas de seguridad:

- Solo un administrador puede usar `/usuarios`.
- Un administrador no puede desactivarse ni cambiarse el rol a sí mismo.
- Siempre debe quedar al menos un administrador activo.
- Los usuarios creados por un administrador reciben contraseña temporal y deben
  cambiarla en el primer inicio de sesión.
- Los clientes se gestionan desde `/clientes` y `/auth/registro`, no desde
  `/usuarios`.

## Analista

- Consulta muestras y órdenes.
- Crea órdenes de análisis.
- Avanza el estado de la orden.
- Registra resultados.
- Consulta la línea de tiempo de la muestra.
- Puede consultar encuestas, pero no administrarlas.

No puede:

- Gestionar clientes, cotizaciones, cupones, pagos ni informes.
- Validar resultados finales.
- Gestionar usuarios.

## Cliente

- Autorregistro y login.
- Consulta y actualiza su perfil.
- Crea una solicitud activa a la vez.
- Consulta sus cotizaciones y firma la aceptación o el rechazo.
- Consulta y paga sus cupones.
- Reporta pagos y consulta su estado.
- Consulta sus muestras, órdenes, informes y trazabilidad.
- Responde la encuesta de satisfacción.
- Registra reclamaciones y adjunta evidencias.
- Desiste de una solicitud en estados tempranos.

No puede ver información de otros clientes ni los puntajes/comentarios de su
encuesta; solo ve que ya respondió.

## Matriz rápida

| Módulo | Cliente | Analista | Coordinador | Administrador |
|---|---|---|---|---|
| Auth/perfil | Propio | Propio | Propio | Propio |
| Clientes | — | — | Gestiona | Gestiona |
| Catálogos | Lee tipologías | Lee | Gestiona | Gestiona |
| Solicitudes | Crea/consulta propias | — | Gestiona | Gestiona |
| Cotizaciones | Consulta/firma propias | — | Gestiona | Gestiona |
| Cupones | Consulta/paga propios | — | Genera/valida | Genera/valida |
| Pagos | Reporta propios | — | Valida | Valida |
| Muestras | Consulta propias | Consulta/asigna trabajo | Recibe/prioriza | Recibe/prioriza |
| Órdenes | Consulta propias | Crea/avanza/resultados | Valida/repite | Valida/repite |
| Informes | Consulta/descarga propios | — | Genera/envía | Genera/envía |
| Encuestas | Responde/consulta estado | Consulta | Consulta/resumen | Consulta/resumen |
| Reclamaciones | Crea/consulta propias | — | Gestiona | Gestiona |
| Reportes | — | — | Consulta | Consulta |
| Auditoría | — | — | Consulta | Consulta |
| Usuarios | — | — | — | Gestiona |
| Configuración | — | — | Parametriza | Parametriza |
