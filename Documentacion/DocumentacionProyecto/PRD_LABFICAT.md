# PRD — LABFICAT

**Documento de requisitos del producto**

| Campo | Valor |
|---|---|
| Producto | Sistema de gestión del Laboratorio de Caracterización Fisicoquímica de Alimentos del Centro Agroturístico — SENA, San Gil, Santander |
| Versión | 1.0 |
| Fecha de elaboración | 25 de noviembre de 2026 |
| Estado | Borrador consolidado para validación del laboratorio |
| Alcance | Producto web completo: experiencia de usuario, operación del laboratorio, reglas, documentos y requisitos de calidad |
| Responsables de aprobación propuestos | Coordinación del laboratorio y responsable del proyecto |
| Fuente de requisitos base | `RF_Y_RNF_corregido.xlsx`: hojas `reqF` y `reqNF` |

> Este PRD conserva los identificadores RF-01 a RF-27 y RNF-01 a RNF-14. Distingue los requisitos de origen, las ampliaciones documentadas y la evidencia de implementación. Las discrepancias se registran como decisiones pendientes; la existencia de código no constituye aprobación de una nueva regla de negocio.

## 1. Resumen ejecutivo

LABFICAT centraliza la prestación de servicios de análisis fisicoquímico de alimentos: registro del cliente, solicitud, cotización, aceptación, gestión del pago, recepción e identificación de muestras, ejecución y validación de ensayos, entrega de resultados y seguimiento de la satisfacción.

El proceso de referencia depende de correos, archivos Excel, formatos institucionales y coordinación manual con Producción de Centro. La plataforma debe reducir la recaptura de datos, conservar el historial, impedir avances sin los prerrequisitos correspondientes y permitir al cliente consultar sus solicitudes.

El producto contempla tres roles: cliente, analista y coordinador. Producción de Centro participa como dependencia externa que emite cupones y recibe recordatorios; las fuentes no establecen un cuarto rol de acceso obligatorio.

## 2. Problema y objetivos

### 2.1 Problemas que resuelve

- Datos de clientes y servicios dispersos entre correo, documentos y registros manuales.
- Reenvío repetitivo de portafolios, cotizaciones y solicitudes de cupón.
- Dificultad para conocer el avance de una muestra y reconstruir decisiones.
- Riesgo de duplicar clientes, códigos, órdenes o documentos.
- Errores de formato y cálculos en documentos elaborados manualmente.
- Necesidad de mantener confidencialidad e imparcialidad durante el análisis.
- Falta de información consolidada para gestión y evaluación del servicio.

### 2.2 Objetivos del producto

| ID | Objetivo | Evidencia de cumplimiento |
|---|---|---|
| OBJ-01 | Centralizar el expediente del servicio | Una solicitud permite consultar sus cotizaciones, pagos, muestras, órdenes, informes e historial autorizado. |
| OBJ-02 | Reducir tareas administrativas repetidas | Los documentos reutilizan datos registrados y las notificaciones se generan a partir de eventos. |
| OBJ-03 | Garantizar trazabilidad | Cada transición relevante conserva fecha, hora, actor y motivo cuando corresponda. |
| OBJ-04 | Proteger información y resultados | Se verifican rol y propiedad del recurso; el analista trabaja sin identidad del cliente. |
| OBJ-05 | Facilitar la entrega documental | Se generan documentos descargables con formatos institucionales y contenido completo. |
| OBJ-06 | Apoyar decisiones de gestión | Reportes filtrables de operación y satisfacción basados en registros del sistema. |

### 2.3 Indicadores

Las siguientes métricas son propuestas de seguimiento; no existen líneas base ni metas porcentuales aprobadas en las fuentes.

| Indicador | Medición | Meta |
|---|---|---|
| Tiempo de cotización | Tiempo entre solicitud y emisión de cotización | Definir tras medir la operación actual. |
| Tiempo de generación de cupón | Tiempo entre solicitud a Producción de Centro y generación | Monitorear casos que superen el umbral de RF-24. |
| Tiempo de entrega | Tiempo entre recepción aceptada y entrega del informe | Acordar por servicio; el PDF de ejemplo indica 15 días hábiles, sin establecer un SLA universal. |
| Integridad del flujo | Transiciones críticas con historial / total de transiciones críticas | 100 % como criterio de aceptación propuesto. |
| Satisfacción | Resultados agregados de encuestas | Definir instrumento y meta con el laboratorio. |
| Rendimiento | Duración de listados y consultas de trazabilidad | Máximo 10 segundos según RNF-12; definir carga de referencia. |
| Disponibilidad | Tiempo disponible / periodo de medición | Pendiente según RNF-14. |

## 3. Usuarios y permisos

| Actor | Necesidades y acciones | Restricciones |
|---|---|---|
| Cliente interno | Registrarse, solicitar servicios, aceptar oferta, consultar avance, responder encuesta y obtener informes | Solo sus recursos; gratuidad sujeta a clasificación validada. |
| Cliente externo | Acciones del cliente y gestión de su pago | Solo sus recursos; pago sujeto a validación del coordinador. |
| Analista | Consultar muestras asignadas, registrar etapas y resultados | No conocer la identidad del solicitante ni validar sus propios resultados como coordinador. |
| Coordinador | Administrar clientes y catálogos; cotizar; gestionar cupones y pagos; recibir y priorizar muestras; validar resultados; emitir informes; atender reclamaciones y generar reportes | Acciones registradas según permisos y trazabilidad. |
| Producción de Centro | Emitir cupón y atender recordatorios | Participación externa; no se presupone integración bancaria ni cuenta de usuario. |

**Reglas de acceso:** el servidor es la autoridad de permisos; ocultar controles en la interfaz no sustituye la autorización. Todo acceso del cliente a archivos, cotizaciones, solicitudes, muestras y resultados debe verificar pertenencia.

**Punto pendiente:** RF-09/RF-10 permiten recepción y codificación por coordinador o analista, mientras el catálogo técnico concentra esos permisos en el coordinador. Resolver en DEC-12.

## 4. Alcance

### 4.1 Incluido

- Registro administrativo y autorregistro de clientes, autenticación y recuperación.
- Solicitudes, portafolio, cotizaciones y aceptación manuscrita en plataforma.
- Gestión de cupón, reporte del pago y revisión.
- Recepción, aceptación o rechazo de muestras, identificación, rotulado y prioridad.
- Órdenes, resultados, validación y repetición de análisis.
- Informes PDF, notificaciones, encuesta integrada y reclamaciones.
- Historial del cliente, trazabilidad, reportes y auditoría.
- Administración de tipologías, ensayos, tarifas y parámetros del sistema.
- Exportación y respaldo manual conforme a RNF-10.
- Versionado e ítems de cotización y relación con muestras, como ampliación documentada.

### 4.2 Fuera del alcance base

- Procesamiento bancario del pago o emisión bancaria automática del cupón.
- Integraciones obligatorias con Drive, SharePoint, Google Forms o Microsoft Forms.
- Automatización de WhatsApp.
- Gestión de inventarios, compras, nómina o contabilidad completa.
- Integración con instrumentos de laboratorio y captura automática de mediciones.
- Aplicaciones móviles nativas y operación sin conexión.
- Despliegue funcional para cafetería, peluquería u otras dependencias: RNF-06 exige posibilidad de adaptación futura.

El mapa de procesos menciona “facturación”, pero no define requisitos de facturación electrónica; no se incorpora esa funcionalidad por inferencia.

## 5. Recorridos y reglas del flujo

### 5.1 Recorrido principal

1. El cliente se registra o el personal autorizado registra el prospecto; sus datos se conservan aunque no continúe.
2. Se registra la solicitud y se comunica el portafolio vigente.
3. El coordinador prepara la cotización con servicios, cantidades y tarifas.
4. El cliente acepta mediante firma capturada en plataforma o rechaza con motivo obligatorio.
5. Para servicios con pago, se gestiona el cupón y el coordinador verifica el pago.
6. Se recibe la muestra, se documentan sus condiciones y se determina aceptación o rechazo.
7. La muestra aceptada recibe identificación y rótulo; se generan las órdenes correspondientes.
8. El analista registra avances y resultados.
9. El coordinador valida; si rechaza, se conserva el historial y se repite el análisis con justificación.
10. Se genera el informe con resultados validados y se registra su entrega.
11. El cliente responde una encuesta única por solicitud antes de descargar el informe desde la plataforma.
12. Se conserva el historial y se habilita la reclamación dentro del plazo establecido.

**Conflictos por resolver:** pago antes de recepción frente a pago antes de informe (DEC-08); envío adjunto por correo frente al requisito de encuesta (DEC-06).

### 5.2 Estados de referencia

Los siguientes nombres proceden del catálogo técnico actual y sirven como vocabulario del producto, no como autorización para transitar libremente entre estados.

| Entidad | Estados |
|---|---|
| Solicitud | Registrada, Cotizada, Aceptada, Desistida, Pago pendiente de verificación, Pago aprobado, Pago rechazado, En análisis, Informe listo, Finalizada, Cerrada |
| Cotización | PENDIENTE, ACEPTADA, RECHAZADA, REEMPLAZADA |
| Cupón | PENDIENTE, GENERADO, UTILIZADO, VENCIDO |
| Reporte/soporte de pago | PENDIENTE_VERIFICACION, APROBADO, RECHAZADO |
| Recepción de muestra | ACEPTADA, RECHAZADA |
| Orden | PENDIENTE, EN_PROCESO, FINALIZADA, INVALIDADA |
| Reclamación | ABIERTA, RESUELTA |

### 5.3 Transiciones y excepciones

| Evento | Condición | Resultado esperado |
|---|---|---|
| Emitir cotización | Solicitud habilitada y catálogo válido | Solicitud cotizada; oferta identificada y trazable. |
| Aceptar oferta | Propietario autenticado y firma válida | Cotización aceptada y habilitación del paso correspondiente. |
| Desistir | Motivo obligatorio, máximo 500 caracteres | Cotización rechazada, solicitud desistida e historial conservado. |
| Aprobar pago | Revisión por coordinador | Pago aprobado, cupón utilizado y solicitud sincronizada. |
| Rechazar pago | Revisión registrada | Cliente informado y posibilidad de corregir/reenviar según regla aprobada. |
| Rechazar muestra | Condiciones no conformes y motivo | Registro conservado y posibilidad de nueva recepción. |
| Finalizar orden | Resultados requeridos completos | Orden disponible para validación. |
| Rechazar resultados | Justificación del coordinador | Historial previo conservado y nueva iteración identificada. |
| Emitir informe | Ensayos exigidos completados y validados | PDF asociado a la muestra y actualización del avance global. |
| Descargar informe | Propietario y encuesta respondida | PDF entregado y fecha de descarga registrada. |

Para solicitudes con varios ítems, la regla documentada de ampliación exige completar las muestras e informes correspondientes antes de declarar el conjunto listo. Debe definirse también el cierre global y la entrega parcial (DEC-13).

### 5.4 Invariantes

- Ningún resultado rechazado o de una iteración invalidada se incorpora como resultado válido.
- Una orden debe corresponder a un ensayo contratado para la muestra/ítem.
- La gratuidad se aplica de forma coherente en cálculo, documento y habilitación del pago.
- Un cupón utilizado no se reutiliza; el reemplazo de uno vencido requiere resolver DEC-09.
- Cambios relacionados de estado deben persistir de forma consistente.
- Los códigos no se duplican, incluso con operaciones concurrentes.
- Prioridad y nombre del analista no se exponen al cliente.
- Las decisiones y resultados históricos no se eliminan para simular una corrección.

## 6. Requisitos funcionales y trazabilidad

**Fuente de todas las filas:** S01, hoja `reqF`. Prioridad original: alta salvo RF-03, media. Los criterios siguientes operacionalizan las restricciones de la matriz; no certifican cumplimiento actual.

| ID | Requisito y alcance | Criterios de aceptación | Dependencias / decisiones |
|---|---|---|---|
| RF-01 | Registro de clientes, incluidos prospectos que no continúan | Guardar identificación y contacto sin duplicar; exigir selección de tipología conforme a política aprobada; conservar el registro tras desistimiento. | RF-21, RF-23; DEC-01. |
| RF-02 | Autorregistro de clientes | Rechazar documento/correo duplicados; validar nombre de hasta 100 caracteres, documento numérico de 6–15 dígitos, correo de hasta 100 y teléfono de 10 dígitos; asignar tipo sin permitir escalamiento de rol. | RF-27; DEC-01, DEC-02. |
| RF-03 | Envío automático del portafolio | Cada solicitud nueva dispara comunicación del catálogo vigente y datos necesarios para continuar; conservar evidencia del envío o fallo. | RF-25; correo y notificaciones. |
| RF-04 | Generación y envío de cotización | Calcular importes por servicios y tarifa; aplicar $0 a internos según regla aprobada; generar `.xlsx` y entregarlo por plataforma/correo; valores del documento deben coincidir con la oferta. | RF-01, RF-25; DEC-02, DEC-11. |
| RF-05 | Confirmación de cotización | Aceptación mediante dibujo de firma en plataforma, guardada como PNG con fecha, hora e IP; no aceptar archivo de firma ni correo como sustituto según S01; rechazo exige motivo de hasta 500 caracteres y cierra el proceso. | RF-04; DEC-07. |
| RF-06 | Gestión y seguimiento del cupón | Solo externos con cotización aprobada; registrar solicitud y estados; permitir consulta al cliente; cupón de uso único, con vencimiento calculado desde generación. S01 establece 15 días calendario parametrizables. | RF-05; DEC-03, DEC-09. |
| RF-07 | Carga de soporte de pago | Recibir PDF/JPG/PNG de hasta 5 MB, asociado a solicitud activa del cliente; rechazar formatos/tamaños inválidos; almacenar y presentar al coordinador para revisión. | RF-06; DEC-10: la evolución técnica eliminó el archivo. |
| RF-08 | Validación del pago | Solo personal autorizado aprueba/rechaza; registrar fecha y hora; actualizar el flujo y comunicar resultado por correo y sección de pago; permitir corrección tras rechazo. | RF-07; DEC-08, DEC-10. |
| RF-09 | Recepción de muestras | Registrar solicitud, descripción, tipo, envases, cantidad/unidad, estado físico, conservación/temperatura, recepción y receptor; observaciones opcionales; comparar cantidad con mínimo por análisis y advertir insuficiencia. | RF-08 cuando corresponda; DEC-04, DEC-08, DEC-12. |
| RF-10 | Asignación de código de muestra | Permitir código manual o automático según S01; validar formato y unicidad, respetar orden de llegada y registrar asignación; impedir duplicados concurrentes. | RF-09; DEC-05. |
| RF-11 | Impresión de rótulos | Generar PDF con código textual y QR/barras, solicitud, análisis, tipo, recepción, cantidad y conservación; no incluir datos personales; registrar rotulado. | RF-09, RF-10. |
| RF-12 | Registro de avance del análisis | Analista consulta muestras asignadas por código, registra etapa y observaciones; guardar fecha/hora; excluir identidad del cliente en vistas y respuestas accesibles al analista. | RF-09, RF-26. |
| RF-13 | Validación de resultados | Solo coordinador valida; registrar decisión y fecha/hora; resultados rechazados regresan al flujo de análisis; emisión bloqueada hasta validación. | RF-12, RF-14, RF-15. |
| RF-14 | Repetición de análisis | Exigir resultado rechazado y justificación; crear nueva orden/iteración; conservar resultados anteriores y distinguirlos de los vigentes. | RF-13. |
| RF-15 | Generación del informe final | Generar PDF oficial solo con resultados validados; asociarlo a muestra/solicitud; mismo contenido para correo y plataforma; conservar documento emitido. | RF-13; DEC-11, DEC-13. |
| RF-16 | Envío del informe | Enviar PDF validado al correo registrado y registrar fecha/hora y resultado de envío; mantener disponibilidad en plataforma; no confundir intento fallido con entrega. | RF-15; DEC-06. |
| RF-17 | Encuesta de satisfacción | Formulario web propio; una respuesta por solicitud; bloquear descarga del informe hasta responder; almacenar respuestas para reportes. | RF-15, RF-20; DEC-06. |
| RF-18 | Gestión de reclamaciones | Permitir reclamo sobre solicitud propia dentro de cinco días hábiles desde cierre; generar código único `REC-AAAA-NNNN`; admitir hasta cinco evidencias PNG/JPG/JPEG, máximo 5 MB cada una; notificar al coordinador. | RF-19; DEC-14. |
| RF-19 | Consulta de historial | Cliente autenticado consulta únicamente solicitudes propias y detalles autorizados; no alterar registros al consultar. | RF-27, RNF-09. |
| RF-20 | Reportes administrativos | Solo autorizados; filtrar por tipo/estado de solicitud, fechas, tipo de cliente, tipología, análisis y cliente/documento; mostrar y descargar resultados consistentes con registros. | Catálogos, pagos, muestras, encuestas; DEC-16. |
| RF-21 | Gestión de tipologías | Coordinador crea, edita y desactiva categorías; impedir eliminación de categorías referenciadas; reflejar opciones activas en nuevos registros. | RF-01, RF-02; DEC-01. |
| RF-22 | Priorización de muestras | Coordinador asigna Alta=1, Media=3 o Baja=5 con motivo obligatorio; registrar modificación; reordenar trabajo sin exponer prioridad al cliente. | RF-09, RF-12. |
| RF-23 | Base de datos de clientes | Administrar datos personales/empresariales e historial sin duplicados; mantener relación con solicitudes y controlar actualizaciones. | RF-01; DEC-15 sobre documentos históricos. |
| RF-24 | Recordatorio automático de cupón | Revisar pendientes cada 24 horas por defecto; recordar a Producción de Centro cuando superen cinco días hábiles sin generación; permitir configurar umbral y periodo; conservar cada recordatorio y contador consultable. | RF-06; calendario y destinatario configurados. |
| RF-25 | Catálogo de análisis y tarifas | Coordinador crea/edita/desactiva ensayos con parámetros y cantidad mínima; internos a $0; no eliminar registros; S01 impide desactivar análisis con solicitudes asociadas. | RF-03, RF-04; DEC-17. |
| RF-26 | Trazabilidad del cliente | Mostrar estado, último cambio y línea de tiempo de muestras propias; excluir nombre del analista y otros datos internos. | RF-12, RF-19, RNF-12. |
| RF-27 | Autenticación y control de roles | Login/logout y acceso por rol; contraseña mínima de 8 caracteres con mayúscula, minúscula, número y especial, almacenada mediante hash; recuperación con respuesta genérica y enlace de un uso, 30 minutos; nueva contraseña distinta a anterior. | RNF-01, RNF-07, RNF-13. |

### 6.1 Ampliaciones documentadas

Los identificadores AMP no reemplazan ni renumeran la matriz original. Su aprobación de producto debe confirmarse junto con las decisiones asociadas.

| ID | Capacidad | Criterio de aceptación propuesto | Fuente |
|---|---|---|---|
| AMP-01 | Cotización versionada | Identificar oferta como `NNNN-AAAAV#`; conservar versiones anteriores y decidir solo la vigente; definir cuándo se permite nueva versión. | S06, S09, S14. |
| AMP-02 | Múltiples ítems y muestras | Cada ítem contiene descripción y ensayos con cantidades; cada recepción se vincula a versión e ítem; completar una solicitud con al menos dos ítems sin perder trazabilidad. | S03, S06, S09. |
| AMP-03 | Datos institucionales completos | Cotización incluye dirección, ciudad, departamento, cargo y contacto; recepción incluye matriz, lugar, recolector, procedimiento y fecha/hora de recolección. | S03, S06. |
| AMP-04 | Catálogo técnico ampliado | Ensayo identificado por código con unidades, método y técnica; permitir nombres repetidos con códigos diferentes; conservar la simbología institucional sin atribuir acreditaciones no demostradas. | S02, S06, S09. |
| AMP-05 | Acta de recepción exportable | Generar acta `CAT-ST-MI-F-002`, versión 2, con referencia a cotización/ítem, observaciones y responsables. | S03, S09. |
| AMP-06 | Orden de servicios y listado maestro | Mantener correspondencia de datos con formatos institucionales; confirmar si se exige exportación exacta de ambos archivos. | S02, S04; DEC-18. |
| AMP-07 | Consecutivos atómicos | Asignar consecutivos sin colisión, conservando identificadores legados y referencias durante la migración. | S09, S14. |
| AMP-08 | Rechazo y reposición de muestra | Conservar recepción rechazada y motivo; permitir nueva recepción sin borrar la anterior ni generar órdenes sobre una muestra rechazada. | S03, S05, S08. |

## 7. Requisitos no funcionales

**Fuente:** S01, hoja `reqNF`. “Esenecial” en la matriz se normaliza a “Esencial”.

| ID | Requisito | Prioridad original | Criterio de verificación |
|---|---|---|---|
| RNF-01 | Confidencialidad y roles | Esencial | Probar acceso permitido y denegado por rol, propiedad y archivo; verificar anonimato del cliente ante analista. |
| RNF-02 | Autonomía institucional | Esencial | Ejecutar el flujo sin APIs de Drive/SharePoint ni formularios externos; descargar documentos manualmente desde el sistema. |
| RNF-03 | Trazabilidad y auditoría | Esencial | Reconstruir cambios de cotización, pago, ingreso, análisis y cierre con fecha/hora; incluir actor y referencia como criterio de diseño. |
| RNF-04 | Fidelidad documental | Deseable | Comparar documentos con plantillas aprobadas: contenido, totales, encabezados, versiones, firmas y paginación; no omitir ítems. |
| RNF-05 | Simplicidad operativa | Deseable | Reutilizar datos existentes, selección de parámetros por controles simples y ausencia de recaptura innecesaria en el recorrido de prueba. |
| RNF-06 | Adaptabilidad | Deseable | Separar catálogos/configuración y reglas del dominio; documentar puntos de adaptación a otras dependencias. |
| RNF-07 | HTTPS | Esencial | Verificar HTTPS en despliegue para autenticación, datos personales, pagos y documentos; evitar contenido mixto. |
| RNF-08 | Navegadores | Esencial | Ejecutar recorridos críticos en las dos últimas versiones estables de Chrome, Firefox y Edge al momento de la entrega. |
| RNF-09 | Integridad | Esencial | Verificar unicidad, autorización, consistencia entre estados y conservación de resultados ante errores o concurrencia. |
| RNF-10 | Respaldo y exportación | Esencial | Descargar totalidad de información autorizada para respaldo y auditoría; definir alcance de archivos y probar recuperación con el mecanismo acordado. |
| RNF-11 | Interfaz intuitiva | Deseable | Clientes, analistas y coordinadores completan tareas representativas sin conocimientos técnicos avanzados. |
| RNF-12 | Tiempo de respuesta | Esencial | Listados y trazabilidad no superan 10 segundos bajo condiciones normales previamente especificadas. |
| RNF-13 | Datos personales | Esencial | Contemplar autorización de tratamiento, acceso restringido y procedimiento institucional conforme a Ley 1581 de 2012, incluidos datos de autorreconocimiento. |
| RNF-14 | Disponibilidad | Deseable | Acordar porcentaje, ventana de medición, tolerancia a caídas y recuperación; las fuentes no fijan valores. |

Para cerrar RNF-10, RNF-12 y RNF-14 deben definirse volumen, concurrencia, alcance del respaldo, retención, RPO/RTO y disponibilidad. No se asignan cifras sin aprobación.

## 8. Datos y documentos

### 8.1 Modelo conceptual

| Entidad | Información principal y relación |
|---|---|
| Usuario / rol | Identidad, credenciales, estado y permisos. |
| Cliente / tipología | Contacto, identificación, clasificación, autorización de tratamiento e historial. |
| Solicitud | Cliente, servicios solicitados, estado y cambios históricos. |
| Cotización | Código, versión, cliente, condiciones, ítems, ensayos, cantidades, tarifas, totales y decisión. |
| Cupón / pago | Cotización, importe, generación, vencimiento, reporte y decisión del coordinador. |
| Muestra / recepción | Código, solicitud, cotización/ítem, tipo, matriz, recolección, recepción y condiciones. |
| Orden / resultado / validación | Ensayo de la muestra, analista, iteración, valores por parámetro y decisión del coordinador. |
| Informe | Muestra, resultados válidos, PDF, emisión, envío y descarga. |
| Encuesta / reclamación | Solicitud, respuestas o motivo, evidencias y seguimiento. |
| Auditoría / seguimiento | Actor, evento, fecha/hora, recurso y cambios relevantes. |
| Configuración / contador | Parámetros operativos y secuencias de identificación. |

El SQL de apoyo es referencia conceptual histórica. La arquitectura actual documentada utiliza MongoDB/Mongoose; una importación de datos SQL requiere comprobar que existan datos legados y definir un mapeo, no ejecutar el SQL como esquema vigente.

### 8.2 Documentos institucionales

| Documento | Fuente y formato | Condiciones |
|---|---|---|
| Oferta de servicios | PDF de ejemplo `CAT-ST-OC-F-002`, versión 5; RF-04 exige salida Excel | Distinguir versión del formato de versión de la cotización. El plan menciona plantilla v6: confirmar archivo oficial. |
| Recepción de muestras | `plantillaRecepcionMuestras.xlsx`, `CAT-ST-MI-F-002`, versión 2 | Datos del solicitante y muestra, cotización/ítem, siete observaciones, entrega, recepción y firmas. |
| Orden de servicios | `plantillaServiciosEstablecidos.xlsx`, `CAT-ST-MI-F-003`, versión 2 | El contenido real es una orden de servicios, con matriz de ensayos, responsables, estado y observaciones. |
| Listado maestro | `listadoMaestroDeMuestras.xlsx`, `CAT-ST-MI-F-001`, versión 1 | Consolidar solicitante, muestra, cotización/ítem, emisión/entrega del informe y seguimiento. |
| Rótulo | RF-11, PDF | Identificación física sin datos personales del cliente. |
| Informe de resultados | RF-15/RF-16, PDF | Requiere plantilla oficial aprobada y resultados validados; el archivo de referencia específico debe confirmarse. |

El PDF de oferta contiene cinco filas de ensayos y un ensayo tercerizado con precio distinto de los ejemplos del catálogo. No se debe universalizar la tarifa de $15.000 de los seeds ni limitar el requisito documental a tres ensayos.

**Observaciones de recepción:** recipientes inadecuados; envase roto/abierto/agujereado; microorganismos visibles; fermentación; cantidad insuficiente; identificación faltante o incongruente; otra situación con explicación.

### 8.3 Conservación

- Mantener historial de decisiones, versiones, iteraciones, prioridades y envíos.
- Separar identidad del cliente de la información visible en el trabajo analítico.
- Validar formato, contenido y tamaño de archivos según su propósito.
- Restringir descarga de firmas, evidencias e informes por permisos y propiedad.
- Definir política de retención y exportación con el laboratorio.
- Resolver si se congelan los datos de documentos emitidos: RF-23 describe propagación de cambios, mientras el plan posterior propone snapshots (DEC-15).

## 9. Experiencia de usuario

### 9.1 Áreas principales

- **Acceso:** registro, inicio de sesión, recuperación, restablecimiento y perfil.
- **Cliente:** solicitudes en curso e historial, cotización/firma, cupón/pago, muestras/trazabilidad, informes/encuesta y reclamaciones.
- **Analista:** trabajo asignado, muestra identificada por código, órdenes, resultados y seguimiento.
- **Coordinador:** gestión integral, pendientes de revisión, catálogos, configuración, reportes y auditoría.

### 9.2 Criterios de interacción

Derivados de RNF-05/RNF-11 y de las guías de interfaz del proyecto:

- Mostrar estado actual, siguiente acción disponible y motivo de cualquier bloqueo.
- Formularios con etiquetas, validación comprensible y conservación de datos ante errores corregibles.
- Confirmar acciones relevantes como rechazo, invalidación y emisión.
- Operación por teclado, foco visible y errores que no dependan solo del color.
- Compatibilidad móvil desde 320 px, zoom al 200 % y respeto a movimiento reducido.
- Firma dibujable con mouse o pantalla táctil, con opción de limpiar antes de aceptar.
- Tablas con filtros y paginación; estados de carga, vacío y error.
- Fechas y horas con zona explícita; propuesta operativa `America/Bogota`.
- Identidad visual conforme a `Frontend/desing.md` y tokens de estilos, sin duplicar aquí sus valores.

## 10. Contexto técnico y dependencias

| Componente | Contexto documentado |
|---|---|
| Interfaz | Vue 3, Quasar, Vue Router, Pinia y Vite. |
| API | Node.js, Express, módulos ESM; rutas versionadas y servicios de negocio. |
| Persistencia | MongoDB Atlas / Mongoose; transacciones requieren replica set. |
| Archivos | Cloudflare R2 según README actual; Supabase aparece en documentos históricos. |
| Correo | SMTP/Nodemailer; entrega real depende de configuración y validación operativa. |
| Exportación | Excel y PDF; QR para identificación. |
| Despliegue | Backend puede servir compilación del frontend desde `Backend/public`. |
| Calidad | Pruebas automatizadas, documentación OpenAPI y workflow de CI presentes en el repositorio. |

La elección tecnológica no sustituye los criterios de negocio. Las dependencias operativas incluyen catálogo/tarifas aprobados, formatos institucionales vigentes, destinatario de Producción de Centro, calendario de días hábiles, acceso al almacenamiento y servicio de correo.

## 11. Estado de referencia y brechas

**Corte:** revisión documental y lectura puntual del repositorio local al 25/11/2026. Hay modificaciones locales previas; esta sección describe evidencia disponible, no una certificación de producción. No se ejecutó la suite funcional para elaborar este documento.

| Área | Evidencia | Conclusión para el PRD |
|---|---|---|
| Fases 0/1 | Informe registra arranque, validaciones, migración y pruebas | Avance histórico reportado; no tomar su catálogo inicial como regla actual. |
| Fase 2A | Informe reporta flujo, estados, propiedad y 95 pruebas | Base funcional documentada, anterior a ampliaciones de ítems/plantillas. |
| Fase 2B | Informe reporta extracción de servicios y 119 pruebas | Avance arquitectónico histórico. |
| Plantillas y catálogo | README registra 35 ensayos, 16 tipologías, códigos y generadores | Reconciliar con RF originales y validar documentos completos. |
| Frontend | README describe vistas funcionales por rol | No tratarlo como inexistente por los planes antiguos. |
| Seguridad/auditoría/OpenAPI | `app.js` monta Helmet, auditoría y documentación | Hay integración en código; cumplimiento requiere pruebas específicas. |
| CI | Existe `.github/workflows/ci.yml` | No afirmar que falta; verificar ejecución y cobertura al liberar. |
| Jobs | `server.js` conserva comentadas las referencias de arranque | Automatización programada no acreditada por esta revisión. |
| Pago | Migración 004 documenta eliminación de archivo/formato del soporte | Conflicto directo con RF-07 pendiente de decisión. |
| Excel de cotización | README advierte primer ítem y hasta tres ensayos en plantilla | Riesgo de documento incompleto frente a ofertas de varios ítems/ensayos. |
| Respaldo y disponibilidad | RNF exige capacidades/definiciones, sin evidencia suficiente de cierre | Mantener pendientes RNF-10/RNF-14 hasta validación. |

Los conteos de pruebas de los informes y README son históricos y distintos; no se presentan como conteo actual ni como evidencia de aceptación completa.

## 12. Registro de decisiones pendientes

**Estado de todas las decisiones:** pendiente de validación. Responsable propuesto: coordinación del laboratorio, con apoyo técnico cuando corresponda.

| ID | Diferencia o vacío | Impacto y decisión requerida |
|---|---|---|
| DEC-01 | S01 define 12 tipologías de autorreconocimiento; README/migraciones definen 16 categorías comerciales | Determinar si sustituyen el catálogo o son dimensiones separadas. No equiparar automáticamente clasificación comercial con autorreconocimiento poblacional. Definir mapeo y fallback. |
| DEC-02 | RF-02 deriva interno/externo del correo; README lo deriva de tipología | Confirmar regla tarifaria. La regla posterior identifica Aprendices SENA, CampeSENA, Comunidad SENA y Cooperativas de Aprendices como internas. |
| DEC-03 | RF-06 fija 15 días calendario; README indica 5 y diagrama menciona pago en 5 días | Aprobar duración, unidad y efecto de parametrización. No confundir vencimiento con cinco días hábiles de recordatorio. |
| DEC-04 | RF-09 exige cantidad/unidad y advertencia por mínimo; plan posterior propone campos opcionales | Confirmar obligatoriedad, unidad y umbral por ensayo, y si insuficiencia advierte o bloquea. No universalizar mínimo 300 por una constante técnica. |
| DEC-05 | RF-10 usa `LAB-AAAA-NNNN` y modos manual/automático; plantillas posteriores usan `NNNN-AAAA` | Aprobar formato nuevo, continuidad de códigos antiguos y disponibilidad del modo manual. |
| DEC-06 | RF-15/16 adjuntan informe por correo; RF-17 exige encuesta antes de descarga; diagrama entrega tras encuesta | Definir si encuesta bloquea solo plataforma o toda entrega y precisar evento de finalización/cierre. |
| DEC-07 | RF-05 solo acepta firma dibujada en plataforma; PDF comercial admite otros canales | Aprobar canal válido y actualizar condiciones documentales para evitar contradicción. |
| DEC-08 | Fase 2A exige pago antes de recibir muestra externa; PDF admite pago hasta antes de emitir informe | Definir el punto de bloqueo aplicable al producto y excepciones autorizadas. |
| DEC-09 | RF-06 exige nuevo cupón si vence; Fase 2A documenta uno por cotización | Definir reemplazo/versionado del cupón, historial y unicidad del cupón vigente. |
| DEC-10 | RF-07 exige archivo; migración 004 elimina `ruta_archivo`/`formato` y usa referencia externa | Aprobar reporte sin archivo o restablecer la capacidad exigida; definir evidencia mínima para validar pago. |
| DEC-11 | PDF de oferta v5, plan menciona v6; falta confirmar plantilla oficial del informe | Aprobar formatos maestros y comportamiento con varios ítems y más de tres ensayos. |
| DEC-12 | RF-09/RF-10 autorizan analista o coordinador; permisos técnicos se concentran en coordinador | Confirmar matriz de permisos y compatibilidad de recepción por analista con anonimato del cliente. |
| DEC-13 | Flujo original simple frente a varias muestras e informes | Definir entrega parcial, cierre global, encuesta única y origen del plazo de reclamación. |
| DEC-14 | Cinco días hábiles desde cierre sin calendario detallado | Definir feriados, zona horaria, evento de cierre y cómputo de límites. |
| DEC-15 | RF-23 propaga cambios a documentos históricos; plan propone snapshot al emitir | Aprobar inmutabilidad de documentos emitidos y mecanismo de corrección versionada. |
| DEC-16 | RF-20 menciona “tipo de solicitud”; RNF-10 exige descarga total | Definir catálogo de tipos, formatos de reportes y alcance de exportación integral, incluidos archivos. |
| DEC-17 | RF-25 impide desactivar ensayos con solicitudes asociadas | Precisar si aplica a toda asociación histórica o solo servicios activos, sin perder referencias. |
| DEC-18 | Orden de servicios y listado maestro existen como formatos, sin RF de exportación específica | Confirmar exportación obligatoria y fidelidad exigida para ambos. |
| DEC-19 | RNF-12/RNF-14 carecen de carga y disponibilidad cuantificada | Acordar usuarios concurrentes, volumen, disponibilidad, recuperación y ambiente de medición. |
| DEC-20 | PDF contempla ensayos tercerizados y símbolos técnicos | Definir alcance de tercerización, tarifas especiales y representación de estándares sin inferir acreditación del laboratorio. |

Las decisiones aprobadas deben registrar fecha, responsable, regla elegida y RF/RNF afectados. Hasta entonces, se conserva la discrepancia explícita y no se declara el requisito satisfecho por una variante incompatible.

## 13. Prioridades y entregas propuestas

Estas etapas organizan el cierre del producto; no reemplazan las fases históricas del backend ni constituyen estimaciones aprobadas.

| Etapa | Resultado | Condición de salida |
|---|---|---|
| 1. Alineación de negocio | Reglas y formatos maestros acordados | Resolver decisiones que afecten registro, tarifa, pago, recepción, entrega y documentos. |
| 2. Flujo operativo completo | Recorridos interno/externo y multiítem utilizables | Criterios RF críticos probados por rol y estados coherentes. |
| 3. Documentación y automatización | Archivos completos, notificaciones y recordatorios | Verificar documentos con laboratorio, entregas reales y ejecución programada. |
| 4. Calidad y operación | Reportes, respaldo, rendimiento y disponibilidad definidos | Evidencia de RNF esenciales y aceptación de usuario. |

Prioridad de producto: primero integridad, permisos y reglas que bloquean el servicio; después completar documentos y automatización; finalmente cerrar calidad operativa. RF-03 conserva su prioridad original media y los RNF deseables no se reclasifican silenciosamente como esenciales.

## 14. Criterios de aceptación de la entrega

### 14.1 Escenarios obligatorios

| Caso | Recorrido o condición | Resultado verificable |
|---|---|---|
| CA-01 | Registro válido y duplicado | Perfil único, tipología válida y mensajes de validación comprensibles. |
| CA-02 | Cliente interno | Cotización gratuita y recorrido sin pago según clasificación aprobada. |
| CA-03 | Cliente externo | Cotización, cupón, reporte/soporte, validación y habilitación posterior coherentes. |
| CA-04 | Rechazo de oferta/pago/muestra | Motivo/historial conservados y cierre o corrección según regla aprobada. |
| CA-05 | Cotización V2 y dos ítems | Versión anterior conservada; muestras vinculadas correctamente; exportación completa. |
| CA-06 | Rechazo y repetición de ensayo | Iteración anterior identificada y excluida del informe; nueva orden trazable. |
| CA-07 | Entrega y encuesta | Informe válido; acceso por propietario; encuesta única y bloqueo conforme a decisión aprobada. |
| CA-08 | Reclamación | Aceptación dentro del plazo, rechazo fuera de plazo y límites de evidencias aplicados. |
| CA-09 | Autorización negativa | Cliente A no puede leer/modificar/descargar recursos de B; analista no obtiene identidad del cliente. |
| CA-10 | Archivos y concurrencia | Rechazo de archivos inválidos; códigos únicos y sin estados parciales ante operaciones simultáneas. |
| CA-11 | Correo y jobs | Notificaciones trazables; fallos no se reportan como entregas; recordatorios respetan calendario y configuración. |
| CA-12 | RNF operativos | Navegadores compatibles, HTTPS, exportación completa y rendimiento medido bajo carga acordada. |

### 14.2 Definición de terminado

- Requisitos incluidos en la entrega tienen evidencia de prueba vinculada a RF/RNF.
- Decisiones bloqueantes de la entrega están resueltas y documentadas.
- Los tres roles completan sus recorridos con datos representativos.
- El laboratorio verifica formatos, importes, condiciones y contenido de documentos.
- Se conservan integridad, confidencialidad e historial en casos negativos.
- Se valida configuración operativa de correo, archivos, calendario y respaldo.
- Se acuerdan y verifican condiciones de despliegue y recuperación.
- La documentación y los contratos de interfaz/API corresponden al comportamiento entregado.

## 15. Fuentes y criterio de consolidación

Rutas relativas a la raíz del repositorio.

| Fuente | Archivo / conjunto | Uso en este PRD |
|---|---|---|
| S01 | `Documentacion/DocumentacionApoyo/RF_Y_RNF_corregido.xlsx` | Fuente base de 27 RF, 14 RNF, prioridades y restricciones. |
| S02 | `Documentacion/DocumentacionApoyo/plantillaServiciosEstablecidos.xlsx` | Contenido real de orden de servicios, ensayos y seguimiento. |
| S03 | `Documentacion/DocumentacionApoyo/plantillaRecepcionMuestras.xlsx` | Campos, condiciones y observaciones del acta de recepción. |
| S04 | `Documentacion/DocumentacionApoyo/listadoMaestroDeMuestras.xlsx` | Información consolidada de muestras e informes. |
| S05 | `Documentacion/DocumentacionApoyo/Diagrama de procesos LABFICAT.png` y `Mapa de procesos LABFICAT.png` | Proceso de referencia, actores, excepciones y niveles estratégico/misional/soporte. |
| S06 | `Documentacion/DocumentacionApoyo/ejemploCotizacionCliente.pdf` | Oferta institucional, versionado, condiciones, cinco ensayos y tercerización. |
| S07 | `Documentacion/DocumentacionApoyo/ModeloCorregidoLABFICAT.sql` | Entidades y relaciones históricas de referencia. |
| S08 | `Documentacion/DocumentacionProyecto/INFORME_FASE0_FASE1.md`, `INFORME_FASE2A.md` y `INFORME_FASE2B.md` en la raíz | Evolución documentada de validaciones, estados, permisos y servicios. |
| S09 | `Documentacion/DocumentacionApoyo/planCorreccionesModelos.md` | Propuestas de catálogos, datos, códigos, versiones, ítems y migraciones. |
| S10 | `CORRECCIONES_LABFICAT.md` en la raíz y su copia en `Documentacion/DocumentacionProyecto/`; `Documentacion/DocumentacionProyecto/correccionesv2.md` | Diagnósticos y planes históricos; no asumir pendientes como vigentes. |
| S11 | `Backend/README.md` y `Frontend/README.md` | Arquitectura, capacidades declaradas, reglas posteriores y limitaciones. |
| S12 | `Documentacion/DocumentacionProyecto/README.md` y `ESTRUCTURA-CARPETAS.md` | Contexto y organización documental/técnica. |
| S13 | `Frontend/desing.md` y `Frontend/AGENTS.md` | Identidad visual, accesibilidad y criterios de interacción. |
| S14 | `Backend/scripts/migraciones/README.md` | Evolución de catálogos, cotizaciones, muestras y pago sin archivo. |
| S15 | `Backend/src/config/constants.js`, `Backend/src/app.js`, `Backend/src/server.js` y existencia de `.github/workflows/ci.yml` | Contraste puntual de estados, permisos e infraestructura presente. |

**Método:** requisitos originales como base de intención; plantillas y ejemplos como evidencia operacional; planes como propuestas; informes como cortes históricos; README y código como evidencia del estado local. Ante contradicción se registra una decisión, sin presumir aprobación por antigüedad o por implementación.

No se reproducen datos personales de los ejemplos ni credenciales de los informes. El archivo temporal de bloqueo `~$RF_Y_RNF_corregido.xlsx` no se considera fuente documental.

## 16. Glosario

- **Solicitud:** expediente que inicia y agrupa la prestación del servicio.
- **Cotización/oferta:** propuesta técnica y económica presentada al cliente.
- **Ítem:** agrupación de descripción de muestra y ensayos dentro de una cotización.
- **Muestra:** material recibido e identificado para análisis.
- **Matriz:** naturaleza del material analizado, distinta de su presentación/tipo.
- **Ensayo/análisis:** servicio técnico del catálogo, con método, técnica y parámetros.
- **Orden:** ejecución concreta de un ensayo sobre una muestra, incluida su iteración.
- **Validación:** aprobación o rechazo de resultados por el coordinador.
- **Cupón:** instrumento emitido por Producción de Centro para gestionar pago externo.
- **Firma manuscrita digitalizada:** trazo capturado en plataforma; no implica por sí mismo firma criptográfica certificada.
- **Snapshot:** copia de datos relevantes al momento de emitir un documento.
- **RF / RNF:** requerimiento funcional / no funcional.

## 17. Control de cambios

| Versión | Fecha | Cambio |
|---|---|---|
| 1.0 | 2026-11-25 | Consolidación inicial del PRD, trazabilidad de 27 RF y 14 RNF, ampliaciones documentadas, criterios de aceptación y registro de discrepancias. |
