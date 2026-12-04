<script setup>
import { computed } from "vue";
import { RouterLink } from "vue-router";

import EstadoChip from "@/components/Common/EstadoChip.vue";
import LineaPasos from "@/components/Dashboard/LineaPasos.vue";
import { formatDate, formatDateTime } from "@/utils/formatDate";

const props = defineProps({
  solicitud: { type: Object, required: true },
  pasosSolicitud: { type: Array, default: () => [] },
  muestra: { type: Object, default: null },
  pasosMuestra: { type: Array, default: () => [] },
  muestraRechazada: { type: Boolean, default: false },
  ultimoMovimiento: { type: String, default: "" },
  rutaDetalle: { type: String, default: "mi-solicitud" },
});

const codigo = computed(
  () => props.solicitud.codigo_solicitud || "Solicitud"
);
</script>

<template>
  <article
    class="seguimiento"
    :aria-label="`Seguimiento de la solicitud ${codigo}`"
  >
    <header class="seguimiento__cabecera">
      <div class="seguimiento__identidad">
        <RouterLink
          class="seguimiento__codigo"
          :to="{ name: rutaDetalle, params: { id: solicitud._id } }"
        >
          {{ codigo }}
        </RouterLink>
        <span class="seguimiento__fecha">
          {{ formatDate(solicitud.createdAt) }} ·
          {{ (solicitud.analisis || []).length }} ensayos
        </span>
      </div>

      <EstadoChip :estado="solicitud.estado" />
    </header>

    <LineaPasos
      :pasos="pasosSolicitud"
      etiqueta="Avance de la solicitud"
    />

    <div v-if="muestra && !muestraRechazada" class="seguimiento__muestra">
      <div class="seguimiento__muestra-cabecera">
        <span class="seguimiento__muestra-codigo">
          Muestra {{ muestra.codigo_muestra }}
        </span>
        <span v-if="ultimoMovimiento" class="seguimiento__nota">
          Último movimiento: {{ formatDateTime(ultimoMovimiento) }}
        </span>
        <span v-else class="seguimiento__nota">Muestra recibida por el laboratorio</span>
      </div>

      <LineaPasos
        :pasos="pasosMuestra"
        etiqueta="Avance de la muestra"
      />
    </div>

    <p v-else-if="muestra && muestraRechazada" class="seguimiento__alerta">
      La muestra fue rechazada. Revisa las observaciones en el detalle de la
      solicitud.
    </p>

    <p v-else class="seguimiento__nota">
      La muestra aún no ha sido recibida por el laboratorio.
    </p>
  </article>
</template>

<style scoped>
.seguimiento {
  padding: 18px 0;
  border-bottom: 1px solid var(--color-mist);
}

.seguimiento:last-child {
  border-bottom: 0;
}

.seguimiento__cabecera {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.seguimiento__identidad {
  display: grid;
  min-width: 0;
  gap: 2px;
}

.seguimiento__codigo {
  overflow: hidden;
  font-family: var(--font-google-sans-code);
  font-size: 13px;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-strong);
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.seguimiento__codigo:hover {
  color: var(--color-accent-strong);
  text-decoration: underline;
}

.seguimiento__fecha {
  font-size: var(--text-caption);
  color: var(--color-slate);
}

.seguimiento__muestra {
  margin-top: 16px;
  padding: 14px;
  border: 1px solid var(--color-mist);
  border-left: 3px solid var(--color-accent);
  border-radius: var(--radius-lg);
  background: var(--surface-nested);
}

.seguimiento__muestra-cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px 12px;
  margin-bottom: 12px;
}

.seguimiento__muestra-codigo {
  font-family: var(--font-google-sans-code);
  font-size: 12px;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-strong);
}

.seguimiento__nota {
  margin: 0;
  font-size: var(--text-caption);
  color: var(--color-slate);
}

.seguimiento__alerta {
  margin: 14px 0 0;
  padding: 10px 12px;
  border-left: 3px solid var(--color-danger);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--color-danger) 6%, var(--surface-panel));
  font-size: var(--text-caption);
  color: var(--color-danger);
}

@media (width < 600px) {
  .seguimiento__cabecera {
    display: grid;
  }

  .seguimiento__muestra {
    padding: 12px;
  }
}
</style>
