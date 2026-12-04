<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";

import EncabezadoPagina from "@/components/Encabezados/EncabezadoPagina.vue";
import EstadoChip from "@/components/Common/EstadoChip.vue";
import AccesosRapidos from "@/components/Dashboard/AccesosRapidos.vue";
import BarraMetrica from "@/components/Dashboard/BarraMetrica.vue";
import DonutEstados from "@/components/Dashboard/DonutEstados.vue";
import KpiStrip from "@/components/Dashboard/KpiStrip.vue";
import SeguimientoSolicitud from "@/components/Dashboard/SeguimientoSolicitud.vue";
import { useNotificar } from "@/composables/useNotificar";
import { useAuthStore } from "@/store/Auth";
import { useGeneralStore } from "@/store/General";
import * as catalogos from "@/services/catalogos.service";
import * as cotizaciones from "@/services/cotizaciones.service";
import * as cupones from "@/services/cupones.service";
import * as informes from "@/services/informes.service";
import * as muestras from "@/services/muestras.service";
import * as ordenes from "@/services/ordenes.service";
import * as pagos from "@/services/pagos.service";
import * as reclamaciones from "@/services/reclamaciones.service";
import * as reportes from "@/services/reportes.service";
import * as solicitudes from "@/services/solicitudes.service";
import * as trazabilidad from "@/services/trazabilidad.service";
import { PRIORIDADES, etiquetaEstado } from "@/utils/estados";
import { pasosSolicitud as construirPasosSolicitud } from "@/utils/progresoSolicitud";
import { formatDate, formatDateTime } from "@/utils/formatDate";

const auth = useAuthStore();
const general = useGeneralStore();
const { notificarAdvertencia, notificarError } = useNotificar();

const cargando = ref(true);
const errorCarga = ref(false);

const solicitudesResumen = ref({ items: [], total: 0 });
const muestrasResumen = ref({ porRecepcion: [], porPrioridad: [] });
const operacionResumen = ref({ ordenes: [], informesGenerados: 0, reclamaciones: [] });
const satisfaccionResumen = ref(null);
const recientesSolicitudes = ref([]);
const seguimientoSolicitudes = ref([]);
const recientesOrdenes = ref([]);
const recientesMuestras = ref([]);

const totalesCliente = ref({
  solicitudes: 0,
  cotizaciones: 0,
  cupones: 0,
  pagos: 0,
  muestras: 0,
  informes: 0,
  reclamaciones: 0,
});

const totalesAnalista = ref({
  ordenes: 0,
  enProceso: 0,
  muestras: 0,
  aceptadas: 0,
});

const COLORES_SOLICITUD = {
  Registrada: "var(--color-estado-registrada)",
  Cotizada: "var(--sena-amarillo)",
  Aceptada: "var(--color-accent)",
  Desistida: "var(--color-danger)",
  "Pago pendiente de verificacion": "var(--sena-amarillo)",
  "Pago aprobado": "var(--color-accent-strong)",
  "Pago rechazado": "var(--color-danger)",
  "En analisis": "var(--sena-azul-oscuro)",
  "Informe listo": "var(--sena-violeta)",
  Finalizada: "var(--color-accent-strong)",
  Cerrada: "var(--color-slate)",
};

const COLORES_ORDEN = {
  PENDIENTE: "var(--sena-amarillo)",
  EN_PROCESO: "var(--sena-azul-oscuro)",
  FINALIZADA: "var(--color-accent)",
  INVALIDADA: "var(--color-danger)",
};

const COLORES_RECLAMACION = {
  ABIERTA: "var(--sena-amarillo)",
  RESUELTA: "var(--color-accent)",
};

const COLORES_RECEPCION = {
  ACEPTADA: "var(--color-accent)",
  RECHAZADA: "var(--color-danger)",
};

const COLORES_PRIORIDAD = {
  1: "var(--color-danger)",
  3: "var(--sena-amarillo)",
  5: "var(--color-accent)",
};

const ETIQUETAS_ETAPA = {
  "Recepción y rotulado": "Recepción y rotulado",
  "Ejecución de análisis": "Ejecución de análisis",
  Validacion: "Validación",
  Informe: "Informe",
  "Entrega y encuesta": "Entrega y encuesta",
};

const numero = new Intl.NumberFormat("es-CO");
const numeroDecimal = new Intl.NumberFormat("es-CO", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const saludo = computed(() => {
  const hora = new Date().getHours();
  if (hora < 12) return "Buenos días";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
});

const fechaHoy = computed(() => {
  const texto = new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  return texto.charAt(0).toUpperCase() + texto.slice(1);
});

const subtitulo = computed(() => {
  const nombre = auth.nombreUsuario;
  if (auth.esCliente) {
    return `${saludo.value}, ${nombre}. Este es el estado de tus servicios.`;
  }
  if (auth.esCoordinador) {
    return `${saludo.value}, ${nombre}. Resumen operativo del laboratorio.`;
  }
  return `${saludo.value}, ${nombre}. Tus ordenes y muestras pendientes.`;
});

const rutaSolicitud = computed(() =>
  auth.esCliente ? "mi-solicitud" : "solicitud-detalle"
);

function fmt(valor) {
  return numero.format(Number(valor) || 0);
}

function promedio(valor) {
  return Number.isFinite(Number(valor)) && valor !== null && valor !== undefined
    ? numeroDecimal.format(Number(valor))
    : "-";
}

function pct(parte, total) {
  return total ? Math.round((Number(parte) / Number(total)) * 100) : 0;
}

function sumaTotales(items = []) {
  return items.reduce((suma, item) => suma + Number(item.total || 0), 0);
}

function etiquetaCorta(valor) {
  const texto = etiquetaEstado(valor);
  if (!texto || texto === "-") return "-";
  if (texto === texto.toUpperCase()) {
    const minusculas = texto.toLowerCase();
    return minusculas.charAt(0).toUpperCase() + minusculas.slice(1);
  }
  return texto;
}

function etiquetaPrioridad(valor) {
  return PRIORIDADES.find((item) => item.value === Number(valor))?.label || String(valor);
}

function colorPrioridad(valor) {
  return COLORES_PRIORIDAD[Number(valor)] || "var(--color-slate)";
}

function totalDe(resultado) {
  return resultado.status === "fulfilled"
    ? Number(resultado.value.datos?.total ?? 0)
    : 0;
}

function listaDe(datos) {
  if (Array.isArray(datos)) return datos;
  return datos?.items || datos?.datos || [];
}

function etiquetaEtapa(nombre) {
  return ETIQUETAS_ETAPA[nombre] || nombre || "Avance";
}

function construirPasosMuestra(etapas, linea) {
  const ordenadas = [...etapas].sort(
    (a, b) => Number(a.orden) - Number(b.orden)
  );

  if (!ordenadas.length) {
    return (linea || []).map((item) => ({
      etiqueta: etiquetaEtapa(item.etapa?.nombre || "Avance"),
      estado: "completado",
    }));
  }

  const idsConRegistro = new Set(
    (linea || []).map((item) => String(item.etapa?._id || item.etapa))
  );
  const ultimaOrden = Math.max(
    0,
    ...(linea || []).map((item) => Number(item.etapa?.orden || 0))
  );
  const todos = ordenadas.every((etapa) =>
    idsConRegistro.has(String(etapa._id))
  );

  if (todos) {
    return ordenadas.map((etapa) => ({
      etiqueta: etiquetaEtapa(etapa.nombre),
      estado: "completado",
    }));
  }

  return ordenadas.map((etapa, i) => {
    let estado = "pendiente";

    if (!linea?.length) {
      estado = i === 0 ? "actual" : "pendiente";
    } else if (Number(etapa.orden) < ultimaOrden) {
      estado = "completado";
    } else if (Number(etapa.orden) === ultimaOrden) {
      estado = "actual";
    }

    return { etiqueta: etiquetaEtapa(etapa.nombre), estado };
  });
}

const totalSolicitudes = computed(
  () => Number(solicitudesResumen.value.total) || sumaTotales(solicitudesResumen.value.items)
);
const totalOrdenes = computed(() => sumaTotales(operacionResumen.value.ordenes));
const totalReclamaciones = computed(() => sumaTotales(operacionResumen.value.reclamaciones));
const totalMuestras = computed(
  () =>
    sumaTotales(muestrasResumen.value.porRecepcion) ||
    sumaTotales(muestrasResumen.value.porPrioridad)
);

const solicitudesPorEstado = computed(() =>
  (solicitudesResumen.value.items || [])
    .map((item) => ({
      etiqueta: etiquetaCorta(item._id),
      total: Number(item.total || 0),
      color: COLORES_SOLICITUD[item._id] || "var(--color-slate)",
    }))
    .filter((item) => item.total > 0)
);

const ordenesPorEstado = computed(() =>
  (operacionResumen.value.ordenes || [])
    .map((item) => ({
      etiqueta: etiquetaCorta(item._id),
      total: Number(item.total || 0),
      color: COLORES_ORDEN[item._id] || "var(--color-slate)",
    }))
    .filter((item) => item.total > 0)
);

const reclamacionesPorEstado = computed(() =>
  (operacionResumen.value.reclamaciones || [])
    .map((item) => ({
      etiqueta: etiquetaCorta(item._id),
      total: Number(item.total || 0),
      color: COLORES_RECLAMACION[item._id] || "var(--color-slate)",
    }))
    .filter((item) => item.total > 0)
);

const recepcionMuestras = computed(() =>
  (muestrasResumen.value.porRecepcion || [])
    .map((item) => ({
      etiqueta: etiquetaCorta(item._id),
      total: Number(item.total || 0),
      color: COLORES_RECEPCION[item._id] || "var(--color-slate)",
    }))
    .filter((item) => item.total > 0)
);

const prioridadMuestras = computed(() =>
  (muestrasResumen.value.porPrioridad || [])
    .map((item) => ({
      etiqueta: etiquetaPrioridad(item._id),
      total: Number(item.total || 0),
      color: colorPrioridad(item._id),
    }))
    .filter((item) => item.total > 0)
);

const promedioSatisfaccion = computed(() =>
  promedio(satisfaccionResumen.value?.satisfaccion_general)
);

const porcentajeRecomienda = computed(() => {
  const datos = satisfaccionResumen.value;
  if (!datos || !Number(datos.total)) return "-";
  return `${Math.round((Number(datos.recomiendan) / Number(datos.total)) * 100)}%`;
});

const satisfaccionDimensiones = computed(() => {
  const datos = satisfaccionResumen.value;
  if (!datos) return [];
  return [
    {
      etiqueta: "Tiempo de entrega",
      valor: Number(datos.tiempo_entrega) || 0,
      color: "var(--sena-amarillo)",
    },
    {
      etiqueta: "Atención del personal",
      valor: Number(datos.atencion_personal) || 0,
      color: "var(--sena-azul-oscuro)",
    },
    {
      etiqueta: "Claridad del informe",
      valor: Number(datos.claridad_informe) || 0,
      color: "var(--sena-violeta)",
    },
  ];
});

const porcentajeProceso = computed(() =>
  pct(totalesAnalista.value.enProceso, totalesAnalista.value.ordenes)
);

const porcentajeAceptadas = computed(() =>
  pct(totalesAnalista.value.aceptadas, totalesAnalista.value.muestras)
);

const kpis = computed(() => {
  if (auth.esCoordinador) {
    return [
      {
        etiqueta: "Solicitudes",
        valor: fmt(totalSolicitudes.value),
        detalle: "Registradas",
        icono: "description",
        color: "var(--color-accent-strong)",
        ruta: "solicitudes",
      },
      {
        etiqueta: "Órdenes",
        valor: fmt(totalOrdenes.value),
        detalle: "En operación",
        icono: "biotech",
        color: "var(--sena-azul-oscuro)",
        ruta: "ordenes",
      },
      {
        etiqueta: "Informes",
        valor: fmt(operacionResumen.value.informesGenerados),
        detalle: "Generados",
        icono: "summarize",
        color: "var(--color-accent)",
        ruta: "informes",
      },
      {
        etiqueta: "Reclamaciones",
        valor: fmt(totalReclamaciones.value),
        detalle: "Registradas",
        icono: "report_problem",
        color: "var(--color-danger)",
        ruta: "reclamaciones",
      },
      {
        etiqueta: "Encuestas",
        valor: fmt(satisfaccionResumen.value?.total || 0),
        detalle: "Respondidas",
        icono: "poll",
        color: "var(--sena-violeta)",
        ruta: "encuestas",
      },
      {
      etiqueta: "Satisfaccion",
        valor: promedioSatisfaccion.value,
        detalle: "Promedio / 5",
        icono: "star",
        color: "var(--sena-amarillo)",
        ruta: "reportes",
      },
    ];
  }

  if (auth.esCliente) {
    return [
      {
        etiqueta: "Solicitudes",
        valor: fmt(totalesCliente.value.solicitudes),
        detalle: "Registradas",
        icono: "description",
        color: "var(--color-accent-strong)",
        ruta: "mis-solicitudes",
      },
      {
        etiqueta: "Cotizaciones",
        valor: fmt(totalesCliente.value.cotizaciones),
        detalle: "Recibidas",
        icono: "request_quote",
        color: "var(--sena-amarillo)",
        ruta: "mis-cotizaciones",
      },
      {
        etiqueta: "Pagos",
        valor: fmt(totalesCliente.value.pagos),
        detalle: "Reportados",
        icono: "payments",
        color: "var(--color-accent)",
        ruta: "mis-pagos",
      },
      {
        etiqueta: "Informes",
        valor: fmt(totalesCliente.value.informes),
        detalle: "Disponibles",
        icono: "summarize",
        color: "var(--sena-violeta)",
        ruta: "mis-informes",
      },
    ];
  }

  return [
    {
      etiqueta: "Órdenes",
      valor: fmt(totalesAnalista.value.ordenes),
      detalle: "Asignadas",
      icono: "biotech",
      color: "var(--sena-azul-oscuro)",
      ruta: "ordenes",
    },
    {
      etiqueta: "En proceso",
      valor: fmt(totalesAnalista.value.enProceso),
      detalle: "Por finalizar",
      icono: "play_circle",
      color: "var(--sena-amarillo)",
      ruta: "ordenes",
    },
    {
      etiqueta: "Muestras",
      valor: fmt(totalesAnalista.value.muestras),
      detalle: "Recibidas",
      icono: "science",
      color: "var(--color-accent-strong)",
      ruta: "muestras",
    },
    {
      etiqueta: "Aceptadas",
      valor: fmt(totalesAnalista.value.aceptadas),
      detalle: "Listas para análisis",
      icono: "verified",
      color: "var(--color-accent)",
      ruta: "muestras",
    },
  ];
});

const accesos = computed(() => {
  if (auth.esCoordinador) {
    return [
      { titulo: "Validar pagos", icono: "fact_check", color: "var(--color-accent)", ruta: "pagos" },
      { titulo: "Recibir muestras", icono: "science", color: "var(--sena-azul-oscuro)", ruta: "muestras" },
      { titulo: "Ver reportes", icono: "bar_chart", color: "var(--sena-violeta)", ruta: "reportes" },
      { titulo: "Gestionar catálogos", icono: "tune", color: "var(--sena-amarillo)", ruta: "catalogos" },
    ];
  }

  if (auth.esCliente) {
    return [];
  }

  return [
    { titulo: "Órdenes en proceso", icono: "play_circle", color: "var(--sena-amarillo)", ruta: "ordenes" },
    { titulo: "Muestras recibidas", icono: "science", color: "var(--color-accent-strong)", ruta: "muestras" },
  ];
});

const serviciosCliente = computed(() => [
  {
    etiqueta: "Cupones",
    valor: totalesCliente.value.cupones,
    icono: "confirmation_number",
    color: "var(--sena-amarillo)",
    ruta: "mis-cupones",
  },
  {
    etiqueta: "Muestras",
    valor: totalesCliente.value.muestras,
    icono: "science",
    color: "var(--sena-azul-oscuro)",
    ruta: "mis-muestras",
  },
  {
    etiqueta: "Reclamaciones",
    valor: totalesCliente.value.reclamaciones,
    icono: "report_problem",
    color: "var(--color-danger)",
    ruta: "mis-reclamaciones",
  },
]);

async function cargarCoordinador() {
  const [sol, mues, op, sat, recientes] = await Promise.allSettled([
    reportes.resumenSolicitudes(),
    reportes.resumenMuestras(),
    reportes.resumenOperacion(),
    reportes.resumenSatisfaccion(),
    solicitudes.listar({ limit: 5 }),
  ]);

  solicitudesResumen.value =
    sol.status === "fulfilled" ? sol.value.datos || { items: [], total: 0 } : { items: [], total: 0 };
  muestrasResumen.value =
    mues.status === "fulfilled"
      ? mues.value.datos || { porRecepcion: [], porPrioridad: [] }
      : { porRecepcion: [], porPrioridad: [] };
  operacionResumen.value =
    op.status === "fulfilled"
      ? op.value.datos || { ordenes: [], informesGenerados: 0, reclamaciones: [] }
      : { ordenes: [], informesGenerados: 0, reclamaciones: [] };
  satisfaccionResumen.value = sat.status === "fulfilled" ? sat.value.datos : null;
  recientesSolicitudes.value =
    recientes.status === "fulfilled" ? recientes.value.datos?.items || [] : [];

  const fallos = [sol, mues, op, recientes].some((r) => r.status === "rejected");
  const falloSatisfaccion =
    sat.status === "rejected" && sat.reason?.status !== 404;
  errorCarga.value = fallos || falloSatisfaccion;
}

async function cargarCliente() {
  const definiciones = [
    ["solicitudes", () => solicitudes.listarMias({ limit: 5 })],
    ["cotizaciones", () => cotizaciones.listarMias({ limit: 1 })],
    ["cupones", () => cupones.listarMios({ limit: 1 })],
    ["pagos", () => pagos.listarMios({ limit: 1 })],
    ["muestras", () => muestras.listarMias({ limit: 100 })],
    ["informes", () => informes.listarMios({ limit: 1 })],
    ["reclamaciones", () => reclamaciones.listarMias({ limit: 1 })],
  ];

  const resultados = await Promise.allSettled(
    definiciones.map(([, cargarModulo]) => cargarModulo())
  );

  const totales = { ...totalesCliente.value };
  definiciones.forEach(([clave], indice) => {
    const resultado = resultados[indice];
    totales[clave] =
      resultado.status === "fulfilled"
        ? Number(resultado.value.datos?.total ?? 0)
        : 0;
  });
  totalesCliente.value = totales;

  recientesSolicitudes.value =
    resultados[0].status === "fulfilled"
      ? resultados[0].value.datos?.items || []
      : [];

  const [etapasResultado] = await Promise.allSettled([
    catalogos.listarEtapas(),
  ]);
  const etapas =
    etapasResultado.status === "fulfilled"
      ? listaDe(etapasResultado.value.datos)
      : [];

  const muestrasItems =
    resultados[4].status === "fulfilled"
      ? resultados[4].value.datos?.items || []
      : [];
  const mapaMuestras = new Map();
  for (const muestra of muestrasItems) {
    const idSolicitud = String(muestra.solicitud?._id || muestra.solicitud || "");
    if (idSolicitud && !mapaMuestras.has(idSolicitud)) {
      mapaMuestras.set(idSolicitud, muestra);
    }
  }

  const muestrasRecientes = recientesSolicitudes.value
    .map((solicitud) => mapaMuestras.get(String(solicitud._id)))
    .filter(Boolean);

  const lineasResultado = await Promise.allSettled(
    muestrasRecientes.map((muestra) => trazabilidad.lineaTiempo(muestra._id))
  );
  const lineaPorMuestra = new Map();
  muestrasRecientes.forEach((muestra, indice) => {
    const resultado = lineasResultado[indice];
    lineaPorMuestra.set(
      String(muestra._id),
      resultado.status === "fulfilled" ? resultado.value.datos || [] : []
    );
  });

  seguimientoSolicitudes.value = recientesSolicitudes.value.map((solicitud) => {
    const muestra = mapaMuestras.get(String(solicitud._id)) || null;
    const linea = muestra
      ? lineaPorMuestra.get(String(muestra._id)) || []
      : [];

    return {
      ...solicitud,
      pasosSolicitud: construirPasosSolicitud(solicitud.estado),
      muestra,
      pasosMuestra:
        muestra && muestra.estado_recepcion !== "RECHAZADA"
          ? construirPasosMuestra(etapas, linea)
          : [],
      muestraRechazada: muestra?.estado_recepcion === "RECHAZADA",
      ultimoMovimiento: linea.length ? linea[linea.length - 1].fecha_hora : "",
    };
  });

  errorCarga.value =
    resultados.some((r) => r.status === "rejected") ||
    etapasResultado.status === "rejected" ||
    lineasResultado.some((r) => r.status === "rejected");
}

async function cargarAnalista() {
  const [listaOrdenes, enProceso, listaMuestras, aceptadas] = await Promise.allSettled([
    ordenes.listar({ limit: 5 }),
    ordenes.listar({ limit: 1, estado: "EN_PROCESO" }),
    muestras.listar({ limit: 5 }),
    muestras.listar({ limit: 1, estado_recepcion: "ACEPTADA" }),
  ]);

  recientesOrdenes.value =
    listaOrdenes.status === "fulfilled" ? listaOrdenes.value.datos?.items || [] : [];
  recientesMuestras.value =
    listaMuestras.status === "fulfilled" ? listaMuestras.value.datos?.items || [] : [];

  totalesAnalista.value = {
    ordenes: totalDe(listaOrdenes),
    enProceso: totalDe(enProceso),
    muestras: totalDe(listaMuestras),
    aceptadas: totalDe(aceptadas),
  };

  errorCarga.value = [listaOrdenes, enProceso, listaMuestras, aceptadas].some(
    (r) => r.status === "rejected"
  );
}

async function cargar() {
  cargando.value = true;
  errorCarga.value = false;

  try {
    if (auth.esCoordinador) await cargarCoordinador();
    else if (auth.esCliente) await cargarCliente();
    else await cargarAnalista();

    general.marcarSincronizacion();

    if (errorCarga.value) {
      notificarAdvertencia("Algunos indicadores no se pudieron cargar");
    }
  } catch (error) {
    errorCarga.value = true;
    notificarError(error);
  } finally {
    cargando.value = false;
  }
}

onMounted(cargar);
</script>

<template>
  <q-page class="contenedor-app dashboard">
    <EncabezadoPagina titulo="Panel de control" :subtitulo="subtitulo">
      <template #acciones>
        <div class="row items-center q-gutter-sm">
          <q-chip v-if="fechaHoy" dense square class="chip-fecha gt-xs">
            {{ fechaHoy }}
          </q-chip>

          <q-btn
            v-if="auth.esCliente"
            unelevated
            no-caps
            color="primary"
            icon="add"
            label="Nueva solicitud"
            :to="{ name: 'mis-solicitudes-nueva' }"
          />

          <q-btn
            v-else-if="auth.esCoordinador"
            outline
            no-caps
            color="primary"
            icon="bar_chart"
            label="Ver reportes"
            :to="{ name: 'reportes' }"
          />

          <q-btn
            flat
            round
            icon="refresh"
            aria-label="Actualizar panel"
            :loading="cargando"
            @click="cargar"
          />
        </div>
      </template>
    </EncabezadoPagina>

    <div v-if="cargando" class="dashboard-skeleton">
      <q-skeleton height="106px" class="skeleton-bloque" />
      <div class="row q-col-gutter-lg q-mt-lg">
        <div class="col-12 col-lg-8">
          <q-skeleton height="340px" class="skeleton-bloque" />
        </div>
        <div class="col-12 col-lg-4">
          <q-skeleton height="340px" class="skeleton-bloque" />
        </div>
      </div>
      <div class="row q-col-gutter-lg q-mt-lg">
        <div class="col-12 col-lg-7">
          <q-skeleton height="260px" class="skeleton-bloque" />
        </div>
        <div class="col-12 col-lg-5">
          <q-skeleton height="260px" class="skeleton-bloque" />
        </div>
      </div>
    </div>

    <template v-else>
      <div v-if="errorCarga" class="dashboard-error" role="status">
        <q-icon name="info" size="20px" aria-hidden="true" />
        <span>Algunos indicadores no se pudieron cargar. Los datos visibles pueden estar incompletos.</span>
        <q-btn flat dense no-caps color="primary" label="Reintentar" @click="cargar" />
      </div>

      <KpiStrip v-if="!auth.esCliente" :kpis="kpis" />

      <template v-if="auth.esCoordinador">
        <div class="row q-col-gutter-lg q-mt-lg">
          <div class="col-12 col-lg-8">
            <section class="panel">
              <header class="panel__header">
                <div>
                  <h2 class="panel__titulo">Flujo de solicitudes</h2>
                  <p class="panel__subtitulo">Distribución por estado</p>
                </div>
                <q-chip dense square class="chip-total">
                  {{ fmt(totalSolicitudes) }} total
                </q-chip>
              </header>

              <DonutEstados
                :datos="solicitudesPorEstado"
                :total="totalSolicitudes"
                etiqueta-centro="Solicitudes"
              />
            </section>
          </div>

          <div class="col-12 col-lg-4">
            <section class="panel satisfacción-panel">
              <header class="panel__header">
                <div>
                  <h2 class="panel__titulo">Satisfacción</h2>
                  <p class="panel__subtitulo">Encuestas de servicio</p>
                </div>
              </header>

              <template v-if="satisfaccionResumen">
                <div class="satisfaccion">
                  <div class="satisfaccion__puntaje">
                    <strong>{{ promedioSatisfaccion }}</strong>
                    <span>/ 5</span>
                  </div>
                  <q-rating
                    :model-value="Number(satisfaccionResumen.satisfaccion_general) || 0"
                    :max="5"
                    readonly
                    color="warning"
                    size="18px"
                    aria-label="Calificación promedio de satisfacción"
                  />
                  <q-chip dense square class="chip-positivo">
                    {{ porcentajeRecomienda }} recomiendan
                  </q-chip>
                  <p class="panel__nota">
                    {{ fmt(satisfaccionResumen.total) }}
                    {{ Number(satisfaccionResumen.total) === 1 ? "encuesta respondida" : "encuestas respondidas" }}
                  </p>
                </div>

                <div class="satisfaccion__barras">
                  <BarraMetrica
                    v-for="dimension in satisfaccionDimensiones"
                    :key="dimension.etiqueta"
                    :etiqueta="dimension.etiqueta"
                    :valor="dimension.valor"
                    :max="5"
                    :valor-texto="`${promedio(dimension.valor)} / 5`"
                    :color="dimension.color"
                  />
                </div>
              </template>

              <p v-else class="panel__vacio">
                Aún no hay encuestas respondidas.
                <router-link class="panel__enlace" :to="{ name: 'encuestas' }">
                  Ver encuestas
                </router-link>
              </p>
            </section>
          </div>
        </div>

        <div class="row q-col-gutter-lg q-mt-lg">
          <div class="col-12 col-lg-8">
            <section class="panel">
              <header class="panel__header">
                <div>
                  <h2 class="panel__titulo">Operación del laboratorio</h2>
                  <p class="panel__subtitulo">Órdenes y reclamaciones por estado</p>
                </div>
              </header>

              <div class="operacion-grid">
                <div>
                  <h3 class="subpanel__titulo">Órdenes</h3>
                  <div v-if="ordenesPorEstado.length" class="lista-barras">
                    <BarraMetrica
                      v-for="item in ordenesPorEstado"
                      :key="item.etiqueta"
                      :etiqueta="item.etiqueta"
                      :valor="pct(item.total, totalOrdenes)"
                      :valor-texto="fmt(item.total)"
                      :color="item.color"
                    />
                  </div>
                  <p v-else class="panel__vacio">Sin órdenes registradas.</p>
                </div>

                <div>
                  <h3 class="subpanel__titulo">Reclamaciones</h3>
                  <div v-if="reclamacionesPorEstado.length" class="lista-barras">
                    <BarraMetrica
                      v-for="item in reclamacionesPorEstado"
                      :key="item.etiqueta"
                      :etiqueta="item.etiqueta"
                      :valor="pct(item.total, totalReclamaciones)"
                      :valor-texto="fmt(item.total)"
                      :color="item.color"
                    />
                  </div>
                  <p v-else class="panel__vacio">Sin reclamaciones registradas.</p>
                </div>

                <div>
                  <h3 class="subpanel__titulo">Informes</h3>
                  <div class="operacion__numero">
                    <strong>{{ fmt(operacionResumen.informesGenerados) }}</strong>
                    <span>generados</span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div class="col-12 col-lg-4">
            <section class="panel">
              <header class="panel__header">
                <div>
                  <h2 class="panel__titulo">Accesos rápidos</h2>
                  <p class="panel__subtitulo">Tareas frecuentes</p>
                </div>
              </header>
              <AccesosRapidos :accesos="accesos" />
            </section>
          </div>
        </div>

        <div class="row q-col-gutter-lg q-mt-lg">
          <div class="col-12 col-lg-7">
            <section class="panel">
              <header class="panel__header">
                <div>
                  <h2 class="panel__titulo">Últimas solicitudes</h2>
                  <p class="panel__subtitulo">Actividad reciente del laboratorio</p>
                </div>
                <router-link class="panel__enlace" :to="{ name: 'solicitudes' }">
                  Ver todas
                </router-link>
              </header>

              <q-list v-if="recientesSolicitudes.length" separator class="lista-reciente">
                <q-item
                  v-for="solicitud in recientesSolicitudes"
                  :key="solicitud._id"
                  clickable
                  class="reciente"
                  role="listitem"
                  :to="{ name: rutaSolicitud, params: { id: solicitud._id } }"
                >
                  <q-item-section>
                    <div class="reciente__linea">
                      <span class="reciente__codigo">{{ solicitud.codigo_solicitud || "Solicitud" }}</span>
                      <EstadoChip :estado="solicitud.estado" />
                    </div>
                    <div class="reciente__meta">
                      <span v-if="solicitud.cliente?.razon_social || solicitud.cliente?.nit">
                        {{ solicitud.cliente.razon_social || solicitud.cliente.nit }} ·
                      </span>
                      {{ formatDate(solicitud.createdAt) }} ·
                      {{ (solicitud.analisis || []).length }} ensayos
                    </div>
                  </q-item-section>
                  <q-item-section side>
                    <q-icon name="chevron_right" size="18px" color="grey-6" aria-hidden="true" />
                  </q-item-section>
                </q-item>
              </q-list>

              <p v-else class="panel__vacio">Aún no hay solicitudes registradas.</p>
            </section>
          </div>

          <div class="col-12 col-lg-5">
            <section class="panel">
              <header class="panel__header">
                <div>
                  <h2 class="panel__titulo">Muestras</h2>
                  <p class="panel__subtitulo">Recepción y prioridad</p>
                </div>
              </header>

              <div class="muestras-grid">
                <div>
                  <h3 class="subpanel__titulo">Recepción</h3>
                  <DonutEstados
                    :datos="recepcionMuestras"
                    :total="totalMuestras"
                    etiqueta-centro="Muestras"
                  />
                </div>

                <div>
                  <h3 class="subpanel__titulo">Prioridad</h3>
                  <div v-if="prioridadMuestras.length" class="lista-barras">
                    <BarraMetrica
                      v-for="item in prioridadMuestras"
                      :key="item.etiqueta"
                      :etiqueta="item.etiqueta"
                      :valor="pct(item.total, totalMuestras)"
                      :valor-texto="fmt(item.total)"
                      :color="item.color"
                    />
                  </div>
                  <p v-else class="panel__vacio">Sin muestras registradas.</p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </template>

      <template v-else-if="auth.esCliente">
        <section class="panel">
          <header class="panel__header">
            <div>
              <h2 class="panel__titulo">Seguimiento de solicitudes</h2>
              <p class="panel__subtitulo">Estado y avance de tus servicios</p>
            </div>
            <router-link class="panel__enlace" :to="{ name: 'mis-solicitudes' }">
              Ver todas
            </router-link>
          </header>

          <div v-if="seguimientoSolicitudes.length" class="seguimiento-lista">
            <SeguimientoSolicitud
              v-for="item in seguimientoSolicitudes"
              :key="item._id"
              :solicitud="item"
              :pasos-solicitud="item.pasosSolicitud"
              :muestra="item.muestra"
              :pasos-muestra="item.pasosMuestra"
              :muestra-rechazada="item.muestraRechazada"
              :ultimo-movimiento="item.ultimoMovimiento"
              :ruta-detalle="rutaSolicitud"
            />
          </div>

          <p v-else class="panel__vacio">
            Aún no tienes solicitudes.
            <router-link class="panel__enlace" :to="{ name: 'mis-solicitudes-nueva' }">
              Crea la primera
            </router-link>
          </p>
        </section>

        <KpiStrip :kpis="kpis" class="q-mt-lg" />

        <div class="row q-col-gutter-lg q-mt-lg">
          <div class="col-12">
            <section class="panel">
              <header class="panel__header">
                <div>
                  <h2 class="panel__titulo">Resumen de servicios</h2>
                  <p class="panel__subtitulo">Cupones, muestras, encuestas y reclamaciones</p>
                </div>
              </header>

              <div class="servicios-grid">
                <RouterLink
                  v-for="servicio in serviciosCliente"
                  :key="servicio.ruta"
                  class="servicio"
                  :to="{ name: servicio.ruta }"
                >
                  <div class="servicio__icono" :style="{ color: servicio.color }" aria-hidden="true">
                    <q-icon :name="servicio.icono" size="20px" />
                  </div>
                  <div class="servicio__texto">
                    <span>{{ servicio.etiqueta }}</span>
                    <strong>{{ fmt(servicio.valor) }}</strong>
                  </div>
                  <q-icon name="chevron_right" size="18px" color="grey-6" aria-hidden="true" />
                </RouterLink>
              </div>
            </section>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="row q-col-gutter-lg q-mt-lg">
          <div class="col-12 col-lg-7">
            <section class="panel">
              <header class="panel__header">
                <div>
                  <h2 class="panel__titulo">Órdenes recientes</h2>
                  <p class="panel__subtitulo">Trabajo asignado</p>
                </div>
                <router-link class="panel__enlace" :to="{ name: 'ordenes' }">
                  Ver todas
                </router-link>
              </header>

              <q-list v-if="recientesOrdenes.length" separator class="lista-reciente">
                <q-item
                  v-for="orden in recientesOrdenes"
                  :key="orden._id"
                  clickable
                  class="reciente"
                  role="listitem"
                  :to="{ name: 'orden-detalle', params: { id: orden._id } }"
                >
                  <q-item-section>
                    <div class="reciente__linea">
                      <span class="reciente__codigo">
                        {{ orden.muestra?.codigo_muestra || "Orden" }}
                      </span>
                      <EstadoChip :estado="orden.estado" />
                    </div>
                    <div class="reciente__meta">
                      {{ orden.analisis?.nombre || "Ensayo" }}
                      <span v-if="Number(orden.numero_iteracion) > 1">
                        · Iteración {{ orden.numero_iteracion }}
                      </span>
                      · {{ formatDate(orden.createdAt) }}
                    </div>
                  </q-item-section>
                  <q-item-section side>
                    <q-icon name="chevron_right" size="18px" color="grey-6" aria-hidden="true" />
                  </q-item-section>
                </q-item>
              </q-list>

              <p v-else class="panel__vacio">No tienes órdenes asignadas.</p>
            </section>
          </div>

          <div class="col-12 col-lg-5">
            <section class="panel">
              <header class="panel__header">
                <div>
                  <h2 class="panel__titulo">Accesos rápidos</h2>
                  <p class="panel__subtitulo">Tu flujo de trabajo</p>
                </div>
              </header>
              <AccesosRapidos :accesos="accesos" />
            </section>
          </div>
        </div>

        <div class="row q-col-gutter-lg q-mt-lg">
          <div class="col-12 col-lg-7">
            <section class="panel">
              <header class="panel__header">
                <div>
                  <h2 class="panel__titulo">Muestras recientes</h2>
                  <p class="panel__subtitulo">Recepciones del laboratorio</p>
                </div>
                <router-link class="panel__enlace" :to="{ name: 'muestras' }">
                  Ver todas
                </router-link>
              </header>

              <q-list v-if="recientesMuestras.length" separator class="lista-reciente">
                <q-item
                  v-for="muestra in recientesMuestras"
                  :key="muestra._id"
                  clickable
                  class="reciente"
                  role="listitem"
                  :to="{ name: 'muestra-detalle', params: { id: muestra._id } }"
                >
                  <q-item-section>
                    <div class="reciente__linea">
                      <span class="reciente__codigo">{{ muestra.codigo_muestra || "Muestra" }}</span>
                      <EstadoChip :estado="muestra.estado_recepcion" />
                    </div>
                    <div class="reciente__meta">
                      {{ muestra.tipo_muestra?.nombre || "Muestra" }} ·
                      Prioridad {{ etiquetaPrioridad(muestra.prioridad) }} ·
                      {{ formatDate(muestra.fecha_recepcion || muestra.createdAt) }}
                    </div>
                  </q-item-section>
                  <q-item-section side>
                    <q-icon name="chevron_right" size="18px" color="grey-6" aria-hidden="true" />
                  </q-item-section>
                </q-item>
              </q-list>

              <p v-else class="panel__vacio">No hay muestras recibidas.</p>
            </section>
          </div>

          <div class="col-12 col-lg-5">
            <section class="panel">
              <header class="panel__header">
                <div>
                  <h2 class="panel__titulo">Carga de trabajo</h2>
                  <p class="panel__subtitulo">Estado de tus asignaciones</p>
                </div>
              </header>

              <div class="lista-barras">
                <BarraMetrica
                  etiqueta="Órdenes en proceso"
                  :valor="porcentajeProceso"
                  :valor-texto="`${fmt(totalesAnalista.enProceso)} de ${fmt(totalesAnalista.ordenes)}`"
                  color="var(--sena-azul-oscuro)"
                />
                <BarraMetrica
                  etiqueta="Muestras aceptadas"
                  :valor="porcentajeAceptadas"
                  :valor-texto="`${fmt(totalesAnalista.aceptadas)} de ${fmt(totalesAnalista.muestras)}`"
                  color="var(--color-accent)"
                />
              </div>

              <p v-if="general.ultimaSincronizacion" class="panel__nota">
                Actualizado {{ formatDateTime(general.ultimaSincronizacion) }}
              </p>
            </section>
          </div>
        </div>
      </template>
    </template>
  </q-page>
</template>

<style scoped>
.dashboard {
  padding-bottom: 48px;
}

.skeleton-bloque {
  border-radius: var(--radius-xl);
}

.dashboard-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  padding: 12px 16px;
  border: 1px solid color-mix(in srgb, var(--color-danger) 26%, transparent);
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--color-danger) 6%, var(--surface-panel));
  color: var(--color-danger);
  font-size: var(--text-body-sm);
}

.dashboard-error span {
  flex: 1 1 220px;
}

.panel {
  height: 100%;
  padding: 20px;
  background: var(--surface-panel);
  border: 1px solid var(--color-mist);
  border-radius: var(--radius-xl);
}

.panel__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}

.panel__titulo {
  margin: 0;
  font-size: 16px;
  line-height: 1.25;
  letter-spacing: -0.2px;
  font-weight: var(--font-weight-bold);
  color: var(--color-text-strong);
}

.panel__subtitulo {
  margin: 3px 0 0;
  font-size: var(--text-caption);
  color: var(--color-slate);
}

.panel__enlace {
  flex: 0 0 auto;
  font-size: var(--text-caption);
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent-strong);
  text-decoration: none;
}

.panel__enlace:hover {
  text-decoration: underline;
}

.panel__vacio {
  margin: 0;
  padding: 18px 0;
  font-size: var(--text-body-sm);
  color: var(--color-slate);
}

.panel__nota {
  margin: 10px 0 0;
  font-size: 11px;
  color: var(--color-slate);
}

.subpanel__titulo {
  margin: 0 0 12px;
  font-size: 11px;
  font-weight: var(--font-weight-bold);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-slate);
}

.chip-fecha,
.chip-total {
  background: var(--surface-nested);
  color: var(--color-slate);
  font-size: 11px;
}

.chip-positivo {
  background: color-mix(in srgb, var(--color-accent) 10%, white);
  color: var(--color-accent-strong);
  font-size: 11px;
}

/* Satisfaction */
.satisfaccion {
  display: grid;
  gap: 8px;
}

.satisfaccion__puntaje {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.satisfaccion__puntaje strong {
  font-size: 40px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-strong);
}

.satisfaccion__puntaje span {
  font-size: var(--text-caption);
  color: var(--color-slate);
}

.satisfaccion__barras {
  display: grid;
  gap: 12px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--color-mist);
}

/* Operation */
.operacion-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 24px;
}

.lista-barras {
  display: grid;
  gap: 12px;
}

.operacion__numero {
  display: grid;
  gap: 2px;
}

.operacion__numero strong {
  font-size: 34px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-strong);
}

.operacion__numero span {
  font-size: var(--text-caption);
  color: var(--color-slate);
}

/* Recent lists */
.lista-reciente {
  margin: 0;
}

.reciente {
  min-height: 58px;
  border-radius: 10px;
}

.reciente:hover {
  background: var(--surface-nested);
}

.reciente__linea {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.reciente__codigo {
  overflow: hidden;
  font-family: var(--font-google-sans-code);
  font-size: 13px;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-strong);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reciente__meta {
  margin-top: 3px;
  overflow: hidden;
  font-size: var(--text-caption);
  color: var(--color-slate);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Coordinator samples */
.muestras-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 24px;
  align-items: start;
}

/* Client services */
.servicios-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
}

.servicio {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 64px;
  padding: 12px 14px;
  border: 1px solid var(--color-mist);
  border-radius: var(--radius-lg);
  color: inherit;
  text-decoration: none;
}

.servicio:hover {
  background: var(--surface-nested);
  border-color: var(--color-accent);
}

.servicio__icono {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--surface-nested);
}

.servicio__texto {
  display: grid;
  flex: 1;
  min-width: 0;
}

.servicio__texto span {
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-slate);
}

.servicio__texto strong {
  font-size: 20px;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-strong);
}

@media (width < 600px) {
  .panel {
    padding: 16px;
  }
}
</style>
