# Flujo completo: solicitar un análisis

API base local: `http://localhost:3000/api/v1`

- Formato de respuesta: `{ ok, mensaje, datos }`.
- Errores: `{ ok: false, mensaje, detalles? }`.
- Autenticación: `Authorization: Bearer <JWT>`.
- Documentación interactiva: `http://localhost:3000/api/docs`.

## 1. Usuarios de prueba

Después de `npm run seed` y `npm run seed:qa`:

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@sena.edu.co` | `Admin123*` |
| Coordinador | `coordinador@sena.edu.co` | `Labficat123*` |
| Cliente interno | `cliente.qa@labficat.test` | `ClienteQA123*` |
| Cliente externo | `cliente.externo.qa@labficat.test` | `ClienteExternoQA123*` |
| Analista | `analista.qa@labficat.test` | `AnalistaQA123*` |

## 2. Catálogo de ubicaciones (nuevo)

Ambos endpoints son públicos porque el registro ocurre antes del login.

```http
GET /catalogos/departamentos
GET /catalogos/departamentos/:codigo/municipios
```

Ejemplo:

```bash
curl.exe "http://localhost:3000/api/v1/catalogos/departamentos"
curl.exe "http://localhost:3000/api/v1/catalogos/departamentos/68/municipios"
```

Respuesta:

```json
{
  "ok": true,
  "mensaje": "Municipios listados",
  "datos": [
    { "codigo": "68001", "nombre": "Bucaramanga" },
    { "codigo": "68081", "nombre": "Barrancabermeja" }
  ]
}
```

Reglas:

- Códigos DANE como **string**: departamento de 2 dígitos, municipio de 5.
- Si se envía uno, se exige el otro.
- El municipio debe pertenecer al departamento.
- Los nombres se derivan del catálogo y se guardan como snapshot.

## 3. Registro y login

```http
POST /auth/registro
POST /auth/login
GET  /auth/perfil
PATCH /auth/contrasena
```

Registro con ubicación:

```json
{
  "nombres": "Ana",
  "apellidos": "Perez",
  "tipo_documento": "CC",
  "numero_documento": "1000000001",
  "correo": "ana@test.local",
  "contrasena": "Labficat123*",
  "tipologia": "<ObjectId de la tipologia>",
  "departamento_codigo": "68",
  "municipio_codigo": "68001",
  "acepta_tratamiento_datos": true
}
```

El backend guarda `departamento: "Santander"` y `ciudad: "Bucaramanga"`.

## 4. Gestión de usuarios (solo administrador)

```http
GET   /usuarios
GET   /usuarios/:id
POST  /usuarios
PATCH /usuarios/:id
PATCH /usuarios/:id/estado
PATCH /usuarios/:id/rol
PATCH /usuarios/:id/contrasena
```

Crear un coordinador:

```json
{
  "nombres": "Laura",
  "apellidos": "Gomez",
  "tipo_documento": "CC",
  "numero_documento": "1000000002",
  "correo": "laura@sena.edu.co",
  "rol": "coordinador"
}
```

Si no se envía `contrasena`, el API genera una temporal y la devuelve **una sola vez** en `datos.contrasena_temporal`. El usuario debe cambiarla en el primer inicio de sesión.

Reglas:

- Solo `administrador` puede usar este módulo.
- No puede desactivarse ni cambiarse el rol a sí mismo.
- Siempre debe quedar al menos un administrador activo.
- Los clientes se gestionan por `/clientes`, no por `/usuarios`.

## 5. Flujo principal

| Paso | Quién | Endpoint | Resultado |
|---|---|---|---|
| 1 | Cliente | `POST /solicitudes` | Solicitud `Registrada` |
| 2 | Coordinador | `POST /cotizaciones` | Solicitud `Cotizada` |
| 3 | Cliente | `PATCH /cotizaciones/:id/decision` | `Aceptada` o `Desistida` |
| 4 | Coordinador | `POST /cupones` | Cupón `PENDIENTE` (solo externos) |
| 5 | Coordinador | `PATCH /cupones/:id/generar` | Cupón `GENERADO` |
| 6 | Cliente | `POST /pagos` | Solicitud `Pago pendiente de verificación` |
| 7 | Coordinador | `PATCH /pagos/:id/validar` | `Pago aprobado` o `Pago rechazado` |
| 8 | Coordinador | `POST /muestras` | Solicitud `En análisis` |
| 9 | Analista | `POST /ordenes` | Orden `PENDIENTE` |
| 10 | Analista | `PATCH /ordenes/:id/estado` | Orden `EN_PROCESO` |
| 11 | Analista | `PUT /ordenes/:id/resultados` | Resultados registrados |
| 12 | Analista | `PATCH /ordenes/:id/estado` | Orden `FINALIZADA` |
| 13 | Coordinador | `POST /trazabilidad/validaciones` | Resultados aprobados |
| 14 | Coordinador | `POST /informes` | Informe generado y PDF en R2 |
| 15 | Cliente | `POST /encuestas` | Encuesta respondida |
| 16 | Cliente | `GET /informes/:id/pdf` | Descarga habilitada |
| 17 | Coordinador | `PATCH /informes/:id/envio` | Solicitud `Finalizada` |

> Los clientes internos (tipologías con `es_interno=true`) y las cotizaciones en 0 se saltan los pasos 4 a 7.

### Paso 1 — Crear solicitud

```http
POST /solicitudes
Authorization: Bearer <TOKEN_CLIENTE>
Content-Type: application/json

{
  "analisis": ["<ObjectIdAnalisis1>", "<ObjectIdAnalisis2>"],
  "descripcion_inicial": "Análisis de agua de pozo"
}
```

El cliente no envía `cliente`: se deriva del token. El coordinador sí debe enviarlo.

### Paso 2 — Cotizar

```http
POST /cotizaciones
Authorization: Bearer <TOKEN_COORDINADOR>

{
  "solicitud": "<ObjectIdSolicitud>",
  "items": [
    {
      "numero": 1,
      "descripcion_muestra": "Agua pozo 1",
      "detalle": [
        { "analisis": "<ObjectIdAnalisis>", "cantidad": 1 }
      ]
    }
  ],
  "observaciones_propuesta": "Pago contra entrega",
  "fecha_validez": "2026-12-31"
}
```

También se acepta el formato legado `detalle` sin `items`.

### Paso 3 — Aceptar o rechazar

Aceptar exige firma PNG:

```http
PATCH /cotizaciones/:id/decision
Authorization: Bearer <TOKEN_CLIENTE>

{
  "decision": "ACEPTADA",
  "firma_base64": "data:image/png;base64,...."
}
```

Rechazar:

```json
{
  "decision": "RECHAZADA",
  "motivo_rechazo": "El precio no se ajusta al presupuesto"
}
```

### Pasos 4 a 7 — Cupón y pago (solo cliente externo)

```http
POST /cupones
Authorization: Bearer <TOKEN_COORDINADOR>

{ "cotizacion": "<ObjectIdCotizacion>" }
```

```http
PATCH /cupones/:id/generar
Authorization: Bearer <TOKEN_COORDINADOR>

{ "codigo_cupon": "CUP-2026-001" }
```

```http
POST /pagos
Authorization: Bearer <TOKEN_CLIENTE>

{
  "cupon": "<ObjectIdCupon>",
  "referencia_externa": "OP-123456",
  "observaciones": "Transferencia Bancolombia"
}
```

```http
PATCH /pagos/:id/validar
Authorization: Bearer <TOKEN_COORDINADOR>

{ "decision": "APROBADO", "observaciones": "Verificado" }
```

### Paso 8 — Recibir muestra (con ubicación DANE)

```http
POST /muestras
Authorization: Bearer <TOKEN_COORDINADOR>

{
  "solicitud": "<ObjectIdSolicitud>",
  "tipo_muestra": "<ObjectIdTipoMuestra>",
  "fecha_recepcion": "2026-12-03T10:00:00.000Z",
  "estado_recepcion": "ACEPTADA",
  "cantidad_recibida": 300,
  "unidad_medida": "ml",
  "matriz": "Agua",
  "departamento_codigo": "68",
  "municipio_codigo": "68001",
  "direccion_toma": "Calle 1 #2-3",
  "lugar_toma": "Pozo 1",
  "recolectada_por": "Ana Perez",
  "procedimiento_muestreo": "Muestreo simple"
}
```

El backend completa `departamento_recoleccion: "Santander"` y
`municipio_recoleccion: "Bucaramanga"`. El acta de recepción imprime ambos.

### Pasos 9 a 13 — Orden y validación

```http
POST /ordenes
Authorization: Bearer <TOKEN_ANALISTA>

{ "muestra": "<ObjectIdMuestra>", "analisis": "<ObjectIdAnalisis>" }
```

```http
PATCH /ordenes/:id/estado
{ "estado": "EN_PROCESO" }
```

```http
PUT /ordenes/:id/resultados
{
  "resultados": [
    { "parametro": "<ObjectIdParametro>", "valor": 7.5 }
  ]
}
```

```http
PATCH /ordenes/:id/estado
{ "estado": "FINALIZADA" }
```

```http
POST /trazabilidad/validaciones
Authorization: Bearer <TOKEN_COORDINADOR>

{ "orden": "<ObjectIdOrden>", "decision": "APROBADO" }
```

### Pasos 14 a 17 — Informe, encuesta y cierre

```http
POST /informes
Authorization: Bearer <TOKEN_COORDINADOR>

{ "muestra": "<ObjectIdMuestra>" }
```

```http
POST /encuestas
Authorization: Bearer <TOKEN_CLIENTE>

{
  "solicitud": "<ObjectIdSolicitud>",
  "satisfaccion_general": 5,
  "tiempo_entrega": 4,
  "atencion_personal": 5,
  "claridad_informe": 4,
  "recomendaria_servicio": true,
  "comentarios": "Excelente servicio"
}
```

```http
GET /informes/:id/pdf
Authorization: Bearer <TOKEN_CLIENTE>
```

```http
PATCH /informes/:id/envio
Authorization: Bearer <TOKEN_COORDINADOR>
```

## 6. CRUD y consultas por recurso

| Recurso | Crear | Listar | Detalle | Actualizar | Estado / acción |
|---|---|---|---|---|---|
| Clientes | `POST /clientes` | `GET /clientes` | `GET /clientes/:id` | `PUT /clientes/:id` | `PATCH /clientes/:id/desactivar` |
| Solicitudes | `POST /solicitudes` | `GET /solicitudes/mias` o `GET /solicitudes` | `GET /solicitudes/:id` | `PUT /solicitudes/:id` (solo `Registrada`) | `PATCH /solicitudes/:id/estado`, `PATCH /solicitudes/:id/desistir` |
| Cotizaciones | `POST /cotizaciones` | `GET /cotizaciones/mias` o `GET /cotizaciones` | `GET /cotizaciones/:id` | `PUT /cotizaciones/:id` | `PATCH /cotizaciones/:id/decision`, `POST /cotizaciones/:id/nueva-version` |
| Cupones | `POST /cupones` | `GET /cupones/mios` o `GET /cupones` | `GET /cupones/:id` | — | `PATCH /cupones/:id/generar`, `PATCH /cupones/:id/estado` |
| Pagos | `POST /pagos` | `GET /pagos/mios` o `GET /pagos` | `GET /pagos/:id` | `PUT /pagos/:id/reenviar` | `PATCH /pagos/:id/validar` |
| Muestras | `POST /muestras` | `GET /muestras/mias` o `GET /muestras` | `GET /muestras/:id` | `PUT /muestras/:id` | `PATCH /muestras/:id/prioridad`, `POST /muestras/:id/rotulo` |
| Órdenes | `POST /ordenes` | `GET /ordenes/mias` o `GET /ordenes` | `GET /ordenes/:id` | `PUT /ordenes/:id/resultados` | `PATCH /ordenes/:id/estado`, `POST /ordenes/:id/repetir` |
| Informes | `POST /informes` | `GET /informes/mios` o `GET /informes` | `GET /informes/:id` | — | `PATCH /informes/:id/envio`, `PATCH /informes/:id/descarga`, `GET /informes/:id/pdf` |
| Encuestas | `POST /encuestas` | `GET /encuestas/mias` o `GET /encuestas` | `GET /encuestas/:id` | — | `GET /encuestas/resumen/global` |
| Trazabilidad | `POST /trazabilidad/seguimiento` | — | `GET /trazabilidad/muestra/:muestraId` | — | `POST /trazabilidad/validaciones` |
| Reclamaciones | `POST /reclamaciones` | `GET /reclamaciones/mias` o `GET /reclamaciones` | `GET /reclamaciones/:id` | — | `PATCH /reclamaciones/:id/estado`, `POST /reclamaciones/:id/evidencias` |

> No hay borrado físico de solicitudes. El cierre se hace con estados
> (`Desistida`, `Cerrada`, `Finalizada`). El cliente puede desistir en estados
> tempranos; después del pago aprobado o del trabajo de laboratorio, la
> cancelación la gestiona el coordinador.

> **Una sola solicitud activa:** si el cliente ya tiene una solicitud que no
> está `Finalizada`, `Cerrada` o `Desistida`, `POST /solicitudes` responde
> `409` con el código de la solicitud activa.

> **Encuestas:** el cliente solo ve `respondida` y `fecha_respuesta`. Los
> puntajes y comentarios quedan para coordinador, analistas y reportes.

Historial y línea de tiempo:

```http
GET /solicitudes/:id/historial
GET /trazabilidad/muestra/:muestraId
```

## 7. Notificaciones e inicio

```http
GET   /notificaciones
GET   /notificaciones/resumen
PATCH /notificaciones/:id/leida
PATCH /notificaciones/leer-todas
GET   /inicio
GET   /solicitudes/:id/resumen
```

Eventos que generan notificacion y correo:

- Cupón generado.
- Pago reportado, aprobado o rechazado.
- Cambio de estado de solicitud.
- Muestra recibida.
- Informe disponible.
- Encuesta respondida.
- Reclamación creada o resuelta.

`GET /inicio` devuelve los pasos del proceso del cliente y las notificaciones
no leídas. El frontend puede hacer polling cada 45–60 segundos.

## 8. Dónde entrar en el frontend

Rutas actuales del router (`Frontend/src/router/index.js`):

| Pantalla | Ruta | Rol |
|---|---|---|
| Registro | `/registro` | Público |
| Login | `/login` | Público |
| Inicio | `/inicio` | Todos |
| Nueva solicitud | `/mis-solicitudes/nueva` | Cliente |
| Mis solicitudes | `/mis-solicitudes` | Cliente |
| Detalle solicitud | `/mis-solicitudes/:id` | Cliente |
| Mis cotizaciones | `/mis-cotizaciones` | Cliente |
| Mis cupones | `/mis-cupones` | Cliente |
| Mis pagos | `/mis-pagos` | Cliente |
| Mis muestras | `/mis-muestras` | Cliente |
| Mis informes | `/mis-informes` | Cliente |
| Mis encuestas | `/mis-encuestas` | Cliente |
| Clientes | `/clientes` | Coordinador |
| Solicitudes | `/solicitudes` | Coordinador |
| Cotizaciones | `/cotizaciones` | Coordinador |
| Cupones | `/cupones` | Coordinador |
| Pagos | `/pagos` | Coordinador |
| Muestras | `/muestras` | Coordinador / Analista |
| Órdenes | `/ordenes` | Coordinador / Analista |
| Informes | `/informes` | Coordinador |
| Encuestas | `/encuestas` | Coordinador |
| Reportes | `/reportes` | Coordinador |

Muchas de esas vistas todavía están en `EnConstruccionView`; para probar la API
mientras el frontend avanza, usa Swagger en `/api/docs` o los `curl` de este
documento.

La gestión de usuarios (`/usuarios`) todavía no tiene vista en el frontend;
se prueba desde Swagger con un token de administrador.

## 9. Orden recomendado para probar

1. `npm run seed` y `npm run seed:qa`.
2. Login con el cliente externo.
3. Crear solicitud.
4. Login con el coordinador y cotizar.
5. Aceptar con el cliente (firma PNG).
6. Generar cupón, reportar pago, aprobar pago.
7. Recibir muestra con departamento y municipio.
8. Crear orden, registrar resultados y validar.
9. Generar informe.
10. Responder encuesta y descargar el PDF.
11. Registrar el envío del informe.
