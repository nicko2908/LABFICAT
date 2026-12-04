<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";

import EncabezadoPagina from "@/components/Encabezados/EncabezadoPagina.vue";
import EmptyState from "@/components/Common/EmptyState.vue";
import EstadoChip from "@/components/Common/EstadoChip.vue";
import LineaPasos from "@/components/Dashboard/LineaPasos.vue";
import LoadingBlock from "@/components/Common/LoadingBlock.vue";
import { useNotificar } from "@/composables/useNotificar";
import {
  documentosRelacionados,
  historial as obtenerHistorial,
  obtener,
} from "@/services/solicitudes.service";
import {
  ESTADO_SOLICITUD,
  colorEstado,
  etiquetaEstado,
  proximaAccionSolicitud,
} from "@/utils/estados";
import { pasosSolicitud } from "@/utils/progresoSolicitud";
import {
  ensayosSolicitud,
  nombreClienteSolicitud,
  tipoClienteSolicitud,
} from "@/utils/solicitudes";
import { formatDate, formatDateTime } from "@/utils/formatDate";
import { formatMoney } from "@/utils/formatMoney";

const DETALLE_ACCION = {
  [ESTADO_SOLICITUD.REGISTRADA]:
    "El laboratorio está preparando la cotización de tus ensayos.",
  [ESTADO_SOLICITUD.COTIZADA]:
    "Revisa la propuesta y confirma si deseas continuar con el análisis.",
  [ESTADO_SOLICITUD.ACEPTADA]:
    "Genera o consulta el cupón de pago para continuar con la recepción de la muestra.",
  [ESTADO_SOLICITUD.PAGO_PENDIENTE_VERIFICACION]:
    "Tu soporte de pago está en revisión. Puedes consultarlo mientras tanto.",
  [ESTADO_SOLICITUD.PAGO_APROBADO]:
    "Pago aprobado. Coordina la entrega de la muestra con el laboratorio.",
  [ESTADO_SOLICITUD.PAGO_RECHAZADO]:
    "El soporte fue rechazado. Reenvía la referencia correcta para continuar.",
  [ESTADO_SOLICITUD.EN_ANALISIS]:
    "Tus muestras están en análisis. El avance se actualiza en el historial.",
  [ESTADO_SOLICITUD.INFORME_LISTO]:
    "Tu informe está listo. Responde la encuesta para habilitar la descarga.",
  [ESTADO_SOLICITUD.FINALIZADA]:
    "La solicitud finalizó. Consulta el informe y los documentos disponibles.",
  [ESTADO_SOLICITUD.CERRADA]:
    "La solicitud está cerrada. Conserva los documentos para tus registros.",
  [ESTADO_SOLICITUD.DESISTIDA]:
    "La solicitud fue desistida. Si necesitas otro análisis, registra una nueva.",
};

const route = useRoute();
const { notificarError } = useNotificar();

const cargando = ref(true);
const error = ref(false);
const solicitud = ref(null);
const historial = ref([]);
const documentos = ref({});

const estado = computed(() => solicitud.value?.estado || "");
const esInterno = computed(
  () => solicitud.value?.cliente?.tipo_cliente === "INTERNO"
);
const ensayos = computed(() => ensayosSolicitud(solicitud.value));
const pasos = computed(() => pasosSolicitud(estado.value));
const tituloAccion = computed(() =>
  proximaAccionSolicitud(estado.value, "cliente")
);
const detalleAccion = computed(
  () =>
    DETALLE_ACCION[estado.value] ||
    "Consulta el avance y los documentos disponibles de la solicitud."
);

const totalEstimado = computed(() => {
  if (esInterno.value) return 0;
  return ensayos.value.reduce(
    (total, analisis) => total + (Number(analisis.tarifa_externo) || 0),
    0
  );
});

const historialReciente = computed(() =>
  [...historial.value].sort(
    (a, b) => new Date(b.fecha_hora) - new Date(a.fecha_hora)
  )
);

/**
 * El botón principal solo aparece cuando el endpoint de documentos confirma
 * que el recurso existe y pertenece a la solicitud del cliente.
 */
const accionPrincipal = computed(() => {
  const documentosCliente = documentos.value || {};

  switch (estado.value) {
    case ESTADO_SOLICITUD.COTIZADA:
      return documentosCliente.cotizacion
        ? {
            etiqueta: "Ver cotización",
            icono: "request_quote",
            destino: {
              name: "mi-cotizacion",
              params: { id: documentosCliente.cotizacion.id },
            },
          }
        : null;

    case ESTADO_SOLICITUD.ACEPTADA:
    case ESTADO_SOLICITUD.PAGO_PENDIENTE_VERIFICACION:
    case ESTADO_SOLICITUD.PAGO_RECHAZADO:
      return documentosCliente.cupon
        ? {
            etiqueta:
              estado.value === ESTADO_SOLICITUD.PAGO_RECHAZADO
                ? "Reenviar pago"
                : "Ver cupón de pago",
            icono: "payments",
            destino: {
              name: "mis-pagos",
              query: { cupon: documentosCliente.cupon.id },
            },
          }
        : null;

    case ESTADO_SOLICITUD.PAGO_APROBADO:
    case ESTADO_SOLICITUD.EN_ANALISIS:
      return documentosCliente.pago
        ? {
            etiqueta: "Ver pago",
            icono: "receipt_long",
            destino: {
              name: "mis-pagos",
              query: { cupon: documentosCliente.pago.cuponId },
            },
          }
        : null;

    case ESTADO_SOLICITUD.INFORME_LISTO:
    case ESTADO_SOLICITUD.FINALIZADA:
    case ESTADO_SOLICITUD.CERRADA:
      return documentosCliente.informe
        ? {
            etiqueta: "Ver informe",
            icono: "summarize",
            destino: {
              name: "mi-informe",
              params: { id: documentosCliente.informe.id },
            },
          }
        : null;

    default:
      return null;
  }
});

const enlacesDocumentos = computed(() => {
  const documentosCliente = documentos.value || {};
  const enlaces = [];

  if (documentosCliente.cotizacion) {
    enlaces.push({
      etiqueta: "Cotización",
      destino: {
        name: "mi-cotizacion",
        params: { id: documentosCliente.cotizacion.id },
      },
    });
  }
  if (documentosCliente.cupon) {
    enlaces.push({
      etiqueta: "Cupón",
      destino: {
        name: "mis-pagos",
        query: { cupon: documentosCliente.cupon.id },
      },
    });
  }
  if (documentosCliente.pago) {
    enlaces.push({
      etiqueta: "Pago",
      destino: {
        name: "mis-pagos",
        query: { cupon: documentosCliente.pago.cuponId },
      },
    });
  }
  if (documentosCliente.informe) {
    enlaces.push({
      etiqueta: "Informe",
      destino: {
        name: "mi-informe",
        params: { id: documentosCliente.informe.id },
      },
    });
  }

  return enlaces;
});

onMounted(cargar);

async function cargar() {
  cargando.value = true;
  error.value = false;

  try {
    const [respuestaSolicitud, respuestaHistorial, respuestaDocumentos] =
      await Promise.allSettled([
        obtener(route.params.id),
        obtenerHistorial(route.params.id),
        documentosRelacionados(route.params.id),
      ]);

    if (respuestaSolicitud.status === "rejected") {
      throw respuestaSolicitud.reason;
    }

    solicitud.value = respuestaSolicitud.value.datos;
    historial.value =
      respuestaHistorial.status === "fulfilled"
        ? respuestaHistorial.value.datos || []
        : [];
    documentos.value =
      respuestaDocumentos.status === "fulfilled"
        ? respuestaDocumentos.value.datos || {}
        : {};
  } catch (err) {
    error.value = true;
    notificarError(err);
  } finally {
    cargando.value = false;
  }
}
</script>

<template>
  <q-page class="contenedor-app">
    <EncabezadoPagina
      titulo="Detalle de solicitud"
      :subtitulo="solicitud?.codigo_solicitud || 'Consulta el estado y los ensayos solicitados'"
    >
      <template #acciones>
        <q-btn
          flat
          no-caps
          color="primary"
          icon="arrow_back"
          label="Volver"
          :to="{ name: 'mis-solicitudes' }"
        />
      </template>
    </EncabezadoPagina>

    <LoadingBlock v-if="cargando" />

    <EmptyState
      v-else-if="error || !solicitud"
      titulo="No se pudo cargar la solicitud"
      detalle="Verifica que la solicitud exista y que tengas acceso a ella."
      icono="error_outline"
    >
      <template #acciones>
        <q-btn flat no-caps color="primary" label="Reintentar" @click="cargar" />
      </template>
    </EmptyState>

    <div v-else class="detalle-flujo">
      <section class="bloque bloque--accion" aria-labelledby="titulo-accion">
        <p class="bloque__etiqueta">Siguiente paso</p>
        <h2 id="titulo-accion" class="bloque__titulo">{{ tituloAccion }}</h2>
        <p class="bloque__detalle">{{ detalleAccion }}</p>

        <div class="acciones">
          <q-btn
            v-if="accionPrincipal"
            unelevated
            no-caps
            color="primary"
            :icon="accionPrincipal.icono"
            :label="accionPrincipal.etiqueta"
            :to="accionPrincipal.destino"
          />
          <p v-else class="accion-pendiente">
            Todavía no hay documentos disponibles para esta etapa.
          </p>
        </div>

        <div v-if="enlacesDocumentos.length > 1" class="documentos">
          <p class="documentos__etiqueta">Documentos disponibles</p>
          <div class="documentos__lista">
            <q-btn
              v-for="enlace in enlacesDocumentos"
              :key="enlace.etiqueta"
              flat
              dense
              no-caps
              color="primary"
              :label="enlace.etiqueta"
              :to="enlace.destino"
            />
          </div>
        </div>
      </section>

      <section class="bloque" aria-labelledby="titulo-progreso">
        <div class="bloque__cabecera">
          <h2 id="titulo-progreso" class="bloque__titulo">Progreso</h2>
          <EstadoChip :estado="solicitud.estado" />
        </div>
        <LineaPasos
          :pasos="pasos"
          :max-visibles="5"
          etiqueta="Avance de la solicitud"
          class="progreso"
        />
        <p class="bloque__pie">
          Registrada el {{ formatDateTime(solicitud.createdAt) }}
        </p>
      </section>

      <section class="bloque" aria-labelledby="titulo-ensayos">
        <h2 id="titulo-ensayos" class="bloque__titulo">Ensayos solicitados</h2>

        <ul v-if="ensayos.length" class="ensayos">
          <li v-for="analisis in ensayos" :key="analisis._id" class="ensayo">
            <div>
              <p class="ensayo__nombre">
                {{ analisis.codigo ? `${analisis.codigo} · ` : "" }}{{ analisis.nombre }}
              </p>
              <p class="ensayo__meta">{{ analisis.unidades || "Sin unidad" }}</p>
            </div>
            <p class="ensayo__costo">
              {{ esInterno ? "Sin costo" : formatMoney(analisis.tarifa_externo) }}
            </p>
          </li>
        </ul>
        <p v-else class="vacio">No hay ensayos registrados.</p>

        <p class="total">
          Total estimado:
          <strong>{{ esInterno ? "Sin costo" : formatMoney(totalEstimado) }}</strong>
        </p>
      </section>

      <section class="bloque" aria-labelledby="titulo-historial">
        <div class="bloque__cabecera">
          <h2 id="titulo-historial" class="bloque__titulo">Historial</h2>
          <span class="nota">Recientes primero</span>
        </div>

        <q-timeline v-if="historialReciente.length" color="primary" class="historial">
          <q-timeline-entry
            v-for="item in historialReciente"
            :key="item._id"
            :title="etiquetaEstado(item.estado)"
            :subtitle="formatDateTime(item.fecha_hora)"
            :color="colorEstado(item.estado)"
            icon="flag"
          >
            <p class="historial__observacion">
              {{ item.observacion || "Sin observaciones." }}
            </p>
            <p class="historial__actor">
              {{
                item.usuario
                  ? `${item.usuario.nombres} ${item.usuario.apellidos}`
                  : "Sistema"
              }}
            </p>
          </q-timeline-entry>
        </q-timeline>
        <p v-else class="vacio">Todavía no hay movimientos registrados.</p>
      </section>

      <details class="bloque bloque--datos">
        <summary class="datos__resumen">
          Descripción y datos del solicitante
        </summary>
        <div class="datos__contenido">
          <dl class="datos__lista">
            <div>
              <dt>Código</dt>
              <dd>{{ solicitud.codigo_solicitud }}</dd>
            </div>
            <div>
              <dt>Cliente</dt>
              <dd>{{ nombreClienteSolicitud(solicitud) }}</dd>
            </div>
            <div>
              <dt>Tipo</dt>
              <dd>{{ tipoClienteSolicitud(solicitud) }}</dd>
            </div>
            <div>
              <dt>Fecha de registro</dt>
              <dd>{{ formatDate(solicitud.createdAt) }}</dd>
            </div>
            <div v-if="solicitud.cliente?.nit">
              <dt>NIT</dt>
              <dd>{{ solicitud.cliente.nit }}</dd>
            </div>
            <div v-if="solicitud.cliente?.telefono">
              <dt>Teléfono</dt>
              <dd>{{ solicitud.cliente.telefono }}</dd>
            </div>
          </dl>

          <div class="datos__descripcion">
            <p class="datos__titulo">Descripción</p>
            <p class="datos__valor">{{ solicitud.descripcion_inicial || "-" }}</p>
          </div>

          <div v-if="solicitud.motivo_desistimiento" class="datos__descripcion">
            <p class="datos__titulo">Motivo de desistimiento</p>
            <p class="datos__valor">{{ solicitud.motivo_desistimiento }}</p>
          </div>
        </div>
      </details>
    </div>
  </q-page>
</template>

<style scoped>
.detalle-flujo {
  display: grid;
  gap: var(--spacing-24);
}

.bloque {
  min-width: 0;
  padding: var(--spacing-24);
  border: 1px solid var(--color-mist);
  border-radius: var(--radius-lg);
  background: var(--surface-panel);
}

.bloque--accion {
  border-color: color-mix(in srgb, var(--color-accent) 35%, var(--color-mist));
  background: color-mix(in srgb, var(--color-accent) 6%, var(--surface-panel));
}

.bloque__cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-8);
}

.bloque__etiqueta {
  margin: 0;
  color: var(--color-accent-strong);
  font-size: var(--text-caption);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.bloque__titulo {
  margin: var(--spacing-8) 0 0;
  color: var(--color-text-strong);
  font-size: var(--text-subheading);
  font-weight: var(--font-weight-semibold);
}

.bloque__detalle {
  margin: var(--spacing-8) 0 0;
  color: var(--color-slate);
  font-size: var(--text-body-sm);
}

.bloque__pie {
  margin: var(--spacing-16) 0 0;
  color: var(--color-slate);
  font-size: var(--text-caption);
}

.acciones {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-8);
  margin-top: var(--spacing-16);
}

.accion-pendiente {
  margin: 0;
  padding: var(--spacing-16);
  border-radius: var(--radius-md);
  background: var(--surface-nested);
  color: var(--color-slate);
  font-size: var(--text-body-sm);
}

.documentos {
  margin-top: var(--spacing-16);
  padding-top: var(--spacing-16);
  border-top: 1px solid var(--color-mist);
}

.documentos__etiqueta {
  margin: 0 0 var(--spacing-8);
  color: var(--color-slate);
  font-size: var(--text-caption);
}

.documentos__lista {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-8);
}

.progreso {
  margin-top: var(--spacing-16);
}

.ensayos {
  margin: var(--spacing-16) 0 0;
  padding: 0;
  list-style: none;
}

.ensayo {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--spacing-16);
  padding-block: var(--spacing-16);
  border-top: 1px solid var(--color-mist);
}

.ensayo:first-child {
  border-top: 0;
}

.ensayo__nombre {
  margin: 0;
  color: var(--color-text-strong);
  font-size: var(--text-body-sm);
  font-weight: var(--font-weight-semibold);
}

.ensayo__meta {
  margin: var(--spacing-8) 0 0;
  color: var(--color-slate);
  font-size: var(--text-caption);
}

.ensayo__costo {
  margin: 0;
  color: var(--color-text-strong);
  font-size: var(--text-body-sm);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
}

.total {
  margin: var(--spacing-16) 0 0;
  padding-top: var(--spacing-16);
  border-top: 1px solid var(--color-mist);
  font-size: var(--text-body-sm);
  text-align: right;
}

.nota {
  color: var(--color-slate);
  font-size: var(--text-caption);
}

.vacio {
  margin: var(--spacing-16) 0 0;
  color: var(--color-slate);
  font-size: var(--text-body-sm);
}

.historial {
  margin-top: var(--spacing-16);
}

.historial__observacion {
  margin: 0;
  font-size: var(--text-body-sm);
}

.historial__actor {
  margin: var(--spacing-8) 0 0;
  color: var(--color-slate);
  font-size: var(--text-caption);
}

.datos__resumen {
  color: var(--color-text-strong);
  font-size: var(--text-body-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.datos__resumen:focus-visible {
  outline: 3px solid var(--color-accent-strong);
  outline-offset: 3px;
}

.datos__contenido {
  margin-top: var(--spacing-16);
  padding-top: var(--spacing-16);
  border-top: 1px solid var(--color-mist);
}

.datos__lista {
  display: grid;
  gap: var(--spacing-16);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  margin: 0;
}

.datos__lista dt {
  color: var(--color-slate);
  font-size: var(--text-caption);
}

.datos__lista dd {
  margin: var(--spacing-8) 0 0;
  color: var(--color-text-strong);
  font-size: var(--text-body-sm);
}

.datos__descripcion {
  margin-top: var(--spacing-24);
}

.datos__titulo {
  margin: 0 0 var(--spacing-8);
  color: var(--color-slate);
  font-size: var(--text-caption);
}

.datos__valor {
  margin: 0;
  font-size: var(--text-body-sm);
  overflow-wrap: anywhere;
}
</style>
