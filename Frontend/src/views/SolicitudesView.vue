<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";

import EncabezadoPagina from "@/components/Encabezados/EncabezadoPagina.vue";
import EstadoChip from "@/components/Common/EstadoChip.vue";
import LoadingBlock from "@/components/Common/LoadingBlock.vue";
import SolicitudCard from "@/components/Domain/SolicitudCard.vue";
import TablaDatos from "@/components/Tables/TablaDatos.vue";
import { useNotificar } from "@/composables/useNotificar";
import { usePaginacion } from "@/composables/usePaginacion";
import { resumenSolicitudes } from "@/services/reportes.service";
import { listar } from "@/services/solicitudes.service";
import {
  ESTADO_SOLICITUD,
  etiquetaEstado,
  proximaAccionSolicitud,
} from "@/utils/estados";
import {
  ensayosSolicitud,
  nombreClienteSolicitud,
  tipoClienteSolicitud,
} from "@/utils/solicitudes";
import { formatDateTime } from "@/utils/formatDate";

const router = useRouter();
const { notificarError } = useNotificar();

const { filas, cargando, paginacion, filtros, cargar, onRequest } = usePaginacion(
  listar,
  { filtros: { estado: "", search: "" } }
);

const conteos = ref([]);
const totalGeneral = ref(0);
const opcionesEstado = Object.values(ESTADO_SOLICITUD);
const hayFiltros = computed(() => Boolean(filtros.estado || filtros.search));

const columnas = [
  { name: "codigo", label: "Código", field: "codigo_solicitud", align: "left", sortable: true },
  { name: "fecha", label: "Fecha", field: "createdAt", align: "left" },
  {
    name: "cliente",
    label: "Cliente",
    field: (fila) => nombreClienteSolicitud(fila),
    align: "left",
  },
  {
    name: "ensayos",
    label: "Ensayos",
    field: (fila) => ensayosSolicitud(fila).length,
    align: "left",
  },
  { name: "estado", label: "Estado", field: "estado", align: "left" },
  {
    name: "accion",
    label: "Próxima acción",
    field: (fila) => proximaAccionSolicitud(fila.estado),
    align: "left",
  },
  { name: "acciones", label: "", align: "right" },
];

function primerosEnsayos(fila) {
  return ensayosSolicitud(fila).slice(0, 2);
}

function ensayosRestantes(fila) {
  return Math.max(0, ensayosSolicitud(fila).length - 2);
}

async function cargarConteos() {
  try {
    const respuesta = await resumenSolicitudes();
    const datos = respuesta?.datos || {};
    const porEstado = new Map(
      (datos.items || []).map((item) => [item._id, Number(item.total) || 0])
    );

    totalGeneral.value = Number(datos.total) || 0;
    conteos.value = opcionesEstado
      .map((estado) => ({ estado, total: porEstado.get(estado) || 0 }))
      .filter((item) => item.total > 0);
  } catch (error) {
    notificarError(error);
  }
}

onMounted(() => {
  cargar();
  cargarConteos();
});

function aplicarFiltros() {
  paginacion.page = 1;
  cargar();
}

function buscar(texto) {
  filtros.search = texto;
  aplicarFiltros();
}

function filtrarEstado(estado) {
  filtros.estado = filtros.estado === estado ? "" : estado;
  aplicarFiltros();
}

function limpiarFiltros() {
  filtros.estado = "";
  filtros.search = "";
  aplicarFiltros();
}

function ver(fila) {
  router.push({ name: "solicitud-detalle", params: { id: fila._id } });
}
</script>

<template>
  <q-page class="contenedor-app">
    <EncabezadoPagina
      titulo="Solicitudes"
      subtitulo="Todas las solicitudes registradas en el laboratorio"
    />

    <section
      v-if="conteos.length"
      class="conteo-estados"
      aria-label="Solicitudes por estado"
    >
      <q-btn
        flat
        dense
        no-caps
        :aria-label="`Todas las solicitudes (${totalGeneral})`"
        :aria-pressed="!filtros.estado"
        :color="!filtros.estado ? 'primary' : 'grey-7'"
        @click="filtrarEstado('')"
      >
        <span>Todas</span>
        <span class="conteo-estados__numero">{{ totalGeneral }}</span>
      </q-btn>
      <q-btn
        v-for="item in conteos"
        :key="item.estado"
        flat
        dense
        no-caps
        :aria-label="`${etiquetaEstado(item.estado)} (${item.total})`"
        :aria-pressed="filtros.estado === item.estado"
        :color="filtros.estado === item.estado ? 'primary' : 'grey-7'"
        @click="filtrarEstado(item.estado)"
      >
        <span>{{ etiquetaEstado(item.estado) }}</span>
        <span class="conteo-estados__numero">{{ item.total }}</span>
      </q-btn>
    </section>

    <div class="row q-col-gutter-md q-mb-md items-center">
      <div class="col-12 col-sm-5 col-md-4">
        <q-select
          v-model="filtros.estado"
          :options="opcionesEstado"
          :option-label="etiquetaEstado"
          outlined
          dense
          clearable
          label="Filtrar por estado"
          aria-label="Filtrar por estado"
          @update:model-value="aplicarFiltros"
        />
      </div>
      <div v-if="hayFiltros" class="col-12 col-sm-auto">
        <q-btn
          flat
          dense
          no-caps
          color="primary"
          icon="filter_alt_off"
          label="Limpiar filtros"
          @click="limpiarFiltros"
        />
      </div>
    </div>

    <div class="contenedor-solicitudes">
      <div
        class="vista-tabla"
        tabindex="0"
        role="region"
        aria-label="Listado de solicitudes"
      >
        <TablaDatos
          :filas="filas"
          :columnas="columnas"
          :cargando="cargando"
          :paginacion="paginacion"
          :filtro="filtros.search"
          servidor
          placeholder-busqueda="Buscar por código"
          etiqueta-busqueda="Buscar solicitudes por código"
          mensaje-vacio="No hay solicitudes registradas"
          @request="onRequest"
          @buscar="buscar"
        >
          <template #acciones-tabla>
            <span class="text-caption text-grey-7" aria-live="polite">
              Mostrando {{ filas.length }} de {{ paginacion.rowsNumber }}
            </span>
          </template>

          <template #body-cell-fecha="{ value }">
            <q-td>{{ formatDateTime(value) }}</q-td>
          </template>

          <template #body-cell-cliente="{ row }">
            <q-td>
              <div class="celda-cliente">{{ nombreClienteSolicitud(row) }}</div>
              <q-chip
                v-if="tipoClienteSolicitud(row) !== '-'"
                dense
                outline
                color="grey-7"
                class="q-ma-none celda-tipo"
              >
                {{ tipoClienteSolicitud(row) }}
              </q-chip>
            </q-td>
          </template>

          <template #body-cell-ensayos="{ row }">
            <q-td>
              <div class="celda-ensayos">
                <q-chip
                  v-for="analisis in primerosEnsayos(row)"
                  :key="analisis._id"
                  dense
                  outline
                  color="grey-7"
                  class="q-ma-none"
                >
                  {{ analisis.nombre }}
                </q-chip>
                <span v-if="ensayosRestantes(row)" class="text-caption">
                  +{{ ensayosRestantes(row) }}
                </span>
                <span v-if="!ensayosSolicitud(row).length" class="text-caption">-</span>
              </div>
            </q-td>
          </template>

          <template #body-cell-estado="{ value }">
            <q-td>
              <EstadoChip :estado="value" />
            </q-td>
          </template>

          <template #body-cell-accion="{ row }">
            <q-td class="text-caption">
              {{ proximaAccionSolicitud(row.estado) }}
            </q-td>
          </template>

          <template #body-cell-acciones="{ row }">
            <q-td class="text-right">
              <q-btn
                flat
                dense
                no-caps
                color="primary"
                icon="visibility"
                label="Ver"
                :aria-label="`Ver solicitud ${row.codigo_solicitud}`"
                @click="ver(row)"
              />
            </q-td>
          </template>
        </TablaDatos>
      </div>

      <div class="vista-tarjetas">
        <LoadingBlock v-if="cargando" />
        <ul v-else-if="filas.length" class="lista-tarjetas" aria-label="Solicitudes">
          <li v-for="fila in filas" :key="fila._id">
            <SolicitudCard
              :solicitud="fila"
              ruta-detalle="solicitud-detalle"
              :accion="proximaAccionSolicitud(fila.estado)"
            />
          </li>
        </ul>
        <p v-else class="mensaje-vacio">No hay solicitudes registradas</p>
        <p class="text-caption text-grey-7" aria-live="polite">
          Mostrando {{ filas.length }} de {{ paginacion.rowsNumber }}
        </p>
      </div>
    </div>
  </q-page>
</template>

<style scoped>
.conteo-estados {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-8);
  margin-bottom: var(--spacing-16);
}

.conteo-estados__numero {
  margin-left: var(--spacing-8);
  font-variant-numeric: tabular-nums;
  font-weight: var(--font-weight-bold);
}

.contenedor-solicitudes {
  container: solicitudes-lista / inline-size;
}

.vista-tarjetas {
  display: none;
}

.celda-cliente {
  max-inline-size: 22rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.celda-tipo,
.celda-ensayos {
  font-size: var(--text-caption);
}

.celda-ensayos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-8);
  align-items: center;
}

.celda-ensayos .q-chip {
  max-inline-size: 100%;
}

.lista-tarjetas {
  display: grid;
  gap: var(--spacing-16);
  margin: 0;
  padding: 0;
  list-style: none;
}

.lista-tarjetas > li {
  content-visibility: auto;
  contain-intrinsic-size: auto 14rem;
}

.mensaje-vacio {
  margin: 0 0 var(--spacing-8);
  padding: var(--spacing-24) var(--spacing-16);
  border: 1px solid var(--color-mist);
  border-radius: var(--radius-lg);
  color: var(--color-slate);
  text-align: center;
}

@container solicitudes-lista (width < 700px) {
  .vista-tabla {
    display: none;
  }

  .vista-tarjetas {
    display: block;
  }
}
</style>
