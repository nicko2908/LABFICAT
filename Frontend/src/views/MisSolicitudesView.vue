<script setup>
import { computed, onMounted, ref } from "vue";

import EncabezadoPagina from "@/components/Encabezados/EncabezadoPagina.vue";
import EmptyState from "@/components/Common/EmptyState.vue";
import LoadingBlock from "@/components/Common/LoadingBlock.vue";
import SolicitudCard from "@/components/Domain/SolicitudCard.vue";
import { useNotificar } from "@/composables/useNotificar";
import { usePaginacion } from "@/composables/usePaginacion";
import { listarMias } from "@/services/solicitudes.service";
import { LIMITES } from "@/utils/contrato";
import {
  ESTADO_SOLICITUD,
  etiquetaEstado,
  proximaAccionSolicitud,
} from "@/utils/estados";
import { pasosSolicitud } from "@/utils/progresoSolicitud";

const GRUPOS = [
  { clave: "en-curso", etiqueta: "En curso" },
  { clave: "historial", etiqueta: "Historial" },
];

const { notificarError } = useNotificar();
const tabRefs = ref([]);

const {
  filas,
  cargando,
  paginas,
  paginacion,
  filtros,
  cargar,
} = usePaginacion(listarMias, {
  limit: 12,
  filtros: { grupo: "en-curso", estado: "", search: "" },
});

const opcionesEstado = Object.values(ESTADO_SOLICITUD);

const grupoActivo = computed(
  () => GRUPOS.find((grupo) => grupo.clave === filtros.grupo) || GRUPOS[0]
);
const hayFiltros = computed(() => Boolean(filtros.estado || filtros.search));
const mensajeVacio = computed(() => {
  if (hayFiltros.value) {
    return "No hay solicitudes que coincidan con los filtros";
  }
  return filtros.grupo === "historial"
    ? "Todavía no tienes solicitudes en el historial"
    : "Todavía no tienes solicitudes en curso";
});

onMounted(() => {
  cargar().catch(notificarError);
});

function seleccionarGrupo(clave) {
  if (filtros.grupo === clave) return;
  filtros.grupo = clave;
  paginacion.page = 1;
  cargar().catch(notificarError);
}

/**
 * Los tabs filtran con una petición al servidor: el foco se mueve con flechas
 * pero la selección solo cambia al activar (click/Enter/Espacio).
 */
function moverFocoTabs(event, indice) {
  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  const direccion = event.key === "ArrowRight" ? 1 : -1;
  const siguiente = (indice + direccion + GRUPOS.length) % GRUPOS.length;
  tabRefs.value[siguiente]?.focus();
}

function aplicarFiltros() {
  paginacion.page = 1;
  cargar().catch(notificarError);
}

function limpiarFiltros() {
  filtros.estado = "";
  filtros.search = "";
  aplicarFiltros();
}

function cambiarPagina() {
  cargar().catch(notificarError);
}
</script>

<template>
  <q-page class="contenedor-app">
    <EncabezadoPagina
      titulo="Mis solicitudes"
      subtitulo="Seguimiento de tus solicitudes de análisis"
    >
      <template #acciones>
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="add"
          label="Nueva solicitud"
          :to="{ name: 'mis-solicitudes-nueva' }"
        />
      </template>
    </EncabezadoPagina>

    <div class="contenedor-solicitudes">
      <div class="panel-filtros">
        <div class="tabs__lista" role="tablist" aria-label="Grupo de solicitudes">
          <button
            v-for="(grupo, indice) in GRUPOS"
            :id="`tab-${grupo.clave}`"
            :ref="(elemento) => (tabRefs[indice] = elemento)"
            :key="grupo.clave"
            type="button"
            role="tab"
            class="tabs__boton"
            aria-controls="resultados-solicitudes"
            :aria-selected="filtros.grupo === grupo.clave"
            :tabindex="filtros.grupo === grupo.clave ? 0 : -1"
            @click="seleccionarGrupo(grupo.clave)"
            @keydown="moverFocoTabs($event, indice)"
          >
            {{ grupo.etiqueta }}
          </button>
        </div>

        <div class="filtros">
          <q-select
            v-model="filtros.estado"
            :options="opcionesEstado"
            :option-label="etiquetaEstado"
            outlined
            dense
            clearable
            label="Filtrar por estado"
            @update:model-value="aplicarFiltros"
          />

          <q-input
            v-model="filtros.search"
            outlined
            dense
            clearable
            debounce="300"
            :maxlength="LIMITES.busqueda"
            label="Buscar por código"
            placeholder="Ej. SOL-2026-0001"
            @update:model-value="aplicarFiltros"
          >
            <template #prepend>
              <q-icon name="search" aria-hidden="true" />
            </template>
          </q-input>

          <q-btn
            v-if="hayFiltros"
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

      <section
        id="resultados-solicitudes"
        class="resultados"
        role="tabpanel"
        :aria-labelledby="`tab-${filtros.grupo}`"
      >
        <LoadingBlock v-if="cargando" />

        <EmptyState
          v-else-if="!filas.length"
          :titulo="mensajeVacio"
          detalle="Puedes ajustar los filtros o registrar una nueva solicitud."
          icono="inbox"
        >
          <template #acciones>
            <q-btn
              v-if="hayFiltros"
              flat
              no-caps
              color="primary"
              label="Limpiar filtros"
              @click="limpiarFiltros"
            />
            <q-btn
              v-else
              unelevated
              no-caps
              color="primary"
              icon="add"
              label="Nueva solicitud"
              :to="{ name: 'mis-solicitudes-nueva' }"
            />
          </template>
        </EmptyState>

        <template v-else>
          <ul class="lista-tarjetas">
            <li v-for="fila in filas" :key="fila._id">
              <SolicitudCard
                :solicitud="fila"
                ruta-detalle="mi-solicitud"
                ocultar-cliente
                mostrar-progreso
                :pasos="pasosSolicitud(fila.estado)"
                :accion="proximaAccionSolicitud(fila.estado, 'cliente')"
              />
            </li>
          </ul>

          <div class="pie-lista">
            <p class="conteo" aria-live="polite">
              {{ grupoActivo.etiqueta }} · {{ filas.length }} de
              {{ paginacion.rowsNumber }} solicitudes
            </p>
            <q-pagination
              v-model="paginacion.page"
              :max="Math.max(paginas, 1)"
              :disable="cargando || paginas <= 1"
              input
              direction-links
              boundary-links
              color="primary"
              @update:model-value="cambiarPagina"
            />
          </div>
        </template>
      </section>
    </div>
  </q-page>
</template>

<style scoped>
.contenedor-solicitudes {
  container: solicitudes-mias / inline-size;
}

.panel-filtros {
  display: grid;
  gap: var(--spacing-16);
  margin-bottom: var(--spacing-24);
}

.tabs__lista {
  display: flex;
  gap: var(--spacing-8);
  overflow-x: auto;
  border-bottom: 1px solid var(--color-mist);
  scrollbar-color: var(--color-silver) transparent;
  scrollbar-width: thin;
}

.tabs__lista::-webkit-scrollbar {
  block-size: 6px;
}

.tabs__lista::-webkit-scrollbar-thumb {
  border-radius: var(--radius-full);
  background: var(--color-silver);
}

.tabs__boton {
  position: relative;
  flex: none;
  min-block-size: 2.75rem;
  padding: 0 var(--spacing-16);
  border: 0;
  background: transparent;
  color: var(--color-slate);
  font-family: var(--font-plus-jakarta-sans);
  font-size: var(--text-body-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.tabs__boton[aria-selected="true"] {
  color: var(--color-accent-strong);
}

.tabs__boton[aria-selected="true"]::after {
  content: "";
  position: absolute;
  inset: auto 0 0;
  border-block-end: 3px solid var(--color-accent-strong);
}

.tabs__boton:focus-visible {
  outline: 3px solid var(--color-accent-strong);
  outline-offset: 2px;
}

.filtros {
  display: grid;
  gap: var(--spacing-16);
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
}

.lista-tarjetas {
  display: grid;
  gap: var(--spacing-16);
  grid-template-columns: minmax(0, 1fr);
  margin: 0;
  padding: 0;
  list-style: none;
}

.lista-tarjetas > li {
  min-width: 0;
  content-visibility: auto;
  contain-intrinsic-size: auto 20rem;
}

.pie-lista {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-16);
  margin-top: var(--spacing-24);
}

.conteo {
  margin: 0;
  color: var(--color-slate);
  font-size: var(--text-caption);
}

@container solicitudes-mias (width >= 700px) {
  .filtros {
    grid-template-columns: minmax(0, 16rem) minmax(0, 1fr) auto;
  }

  .lista-tarjetas {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (prefers-reduced-motion: no-preference) {
  .tabs__boton {
    transition: color 0.2s ease;
  }
}
</style>
