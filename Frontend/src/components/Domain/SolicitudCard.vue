<script setup>
import { computed } from "vue";
import { RouterLink } from "vue-router";

import EstadoChip from "@/components/Common/EstadoChip.vue";
import LineaPasos from "@/components/Dashboard/LineaPasos.vue";
import {
  ensayosSolicitud,
  nombreClienteSolicitud,
  tipoClienteSolicitud,
} from "@/utils/solicitudes";
import { formatDateTime } from "@/utils/formatDate";

const props = defineProps({
  solicitud: { type: Object, required: true },
  rutaDetalle: { type: String, default: "solicitud-detalle" },
  accion: { type: String, default: "" },
  pasos: { type: Array, default: () => [] },
  mostrarProgreso: { type: Boolean, default: false },
  /** En la vista del cliente se omiten cliente y tipo: siempre es el suyo. */
  ocultarCliente: { type: Boolean, default: false },
});

const codigo = computed(() => props.solicitud.codigo_solicitud || "Solicitud");
const cliente = computed(() => nombreClienteSolicitud(props.solicitud));
const tipoCliente = computed(() => tipoClienteSolicitud(props.solicitud));
const fecha = computed(() => formatDateTime(props.solicitud.createdAt));
const ensayos = computed(() => ensayosSolicitud(props.solicitud));
const ensayosVisibles = computed(() => ensayos.value.slice(0, 2));
const ensayosRestantes = computed(() => Math.max(0, ensayos.value.length - 2));
const enlace = computed(() => ({
  name: props.rutaDetalle,
  params: { id: props.solicitud._id },
}));
</script>

<template>
  <article class="solicitud-tarjeta" :aria-label="`Solicitud ${codigo}`">
    <header class="solicitud-tarjeta__cabecera">
      <h3 class="solicitud-tarjeta__titulo">
        <RouterLink class="solicitud-tarjeta__codigo" :to="enlace">
          {{ codigo }}
        </RouterLink>
      </h3>
      <EstadoChip :estado="solicitud.estado" />
    </header>

    <p class="solicitud-tarjeta__meta">
      {{ fecha }}
      <span v-if="!ocultarCliente && tipoCliente !== '-'"> · {{ tipoCliente }}</span>
    </p>
    <p v-if="!ocultarCliente" class="solicitud-tarjeta__cliente">{{ cliente }}</p>

    <div v-if="ensayos.length" class="solicitud-tarjeta__ensayos">
      <q-chip
        v-for="analisis in ensayosVisibles"
        :key="analisis._id"
        dense
        outline
        color="grey-7"
        class="solicitud-tarjeta__ensayo"
      >
        {{ analisis.nombre }}
      </q-chip>
      <span v-if="ensayosRestantes" class="solicitud-tarjeta__mas">
        +{{ ensayosRestantes }}
      </span>
    </div>

    <LineaPasos
      v-if="mostrarProgreso && pasos.length"
      :pasos="pasos"
      etiqueta="Avance de la solicitud"
      class="solicitud-tarjeta__progreso"
    />

    <p v-if="accion" class="solicitud-tarjeta__accion">
      <q-icon name="arrow_forward" size="14px" aria-hidden="true" />
      <span>{{ accion }}</span>
    </p>

    <RouterLink
      class="solicitud-tarjeta__enlace"
      :to="enlace"
      :aria-label="`Ver solicitud ${codigo}`"
    >
      Ver detalle
      <q-icon name="chevron_right" size="18px" aria-hidden="true" />
    </RouterLink>
  </article>
</template>

<style scoped>
.solicitud-tarjeta {
  display: grid;
  gap: var(--spacing-8);
  min-width: 0;
  padding: var(--spacing-16);
  border: 1px solid var(--color-mist);
  border-radius: var(--radius-lg);
  background: var(--surface-panel);
}

.solicitud-tarjeta__cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-8);
}

.solicitud-tarjeta__titulo {
  min-width: 0;
  margin: 0;
  font-size: var(--text-caption);
  font-weight: var(--font-weight-semibold);
}

.solicitud-tarjeta__codigo {
  overflow-wrap: anywhere;
  font-family: var(--font-google-sans-code);
  font-size: var(--text-caption);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-strong);
  text-decoration: none;
}

.solicitud-tarjeta__codigo:hover {
  color: var(--color-accent-strong);
  text-decoration: underline;
}

.solicitud-tarjeta__meta {
  margin: 0;
  font-size: var(--text-caption);
  color: var(--color-slate);
}

.solicitud-tarjeta__cliente {
  margin: 0;
  overflow-wrap: anywhere;
  font-size: var(--text-body-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-strong);
}

.solicitud-tarjeta__ensayos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-8);
  align-items: center;
}

.solicitud-tarjeta__ensayo {
  max-inline-size: 100%;
  margin: 0;
}

.solicitud-tarjeta__mas {
  font-size: var(--text-caption);
  color: var(--color-slate);
}

.solicitud-tarjeta__progreso {
  margin-top: var(--spacing-8);
  padding-top: var(--spacing-16);
  border-top: 1px solid var(--color-mist);
}

.solicitud-tarjeta__accion {
  display: flex;
  align-items: center;
  gap: var(--spacing-8);
  margin: 0;
  font-size: var(--text-caption);
  color: var(--color-accent-strong);
}

.solicitud-tarjeta__enlace {
  display: inline-flex;
  min-block-size: 2.75rem;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-8);
  padding: 0 var(--spacing-16);
  border-radius: var(--radius-buttons);
  background: color-mix(in srgb, var(--color-accent) 10%, var(--surface-panel));
  font-size: var(--text-body-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent-strong);
  text-decoration: none;
}

.solicitud-tarjeta__enlace:hover {
  background: color-mix(in srgb, var(--color-accent) 18%, var(--surface-panel));
}

.solicitud-tarjeta__codigo:focus-visible,
.solicitud-tarjeta__enlace:focus-visible {
  outline: 3px solid var(--color-accent-strong);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: no-preference) {
  .solicitud-tarjeta__enlace {
    transition: background-color 0.2s ease;
  }
}
</style>
