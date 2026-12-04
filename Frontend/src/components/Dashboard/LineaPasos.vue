<script setup>
import { computed } from "vue";

const props = defineProps({
  pasos: { type: Array, default: () => [] },
  maxVisibles: { type: Number, default: 7 },
  etiqueta: { type: String, default: "Progreso del proceso" },
});

const total = computed(() => props.pasos.length);

const indiceActual = computed(() => {
  const indice = props.pasos.findIndex(
    (paso) => paso.estado === "actual" || paso.estado === "error"
  );
  if (indice >= 0) return indice;

  let ultimoCompletado = -1;
  props.pasos.forEach((paso, i) => {
    if (paso.estado === "completado") ultimoCompletado = i;
  });
  return ultimoCompletado;
});

const maximo = computed(() =>
  Math.min(Math.max(Number(props.maxVisibles) || 7, 1), total.value || 1)
);

const inicio = computed(() => {
  if (total.value <= maximo.value) return 0;
  const centro = Math.floor(maximo.value / 2);
  return Math.min(
    Math.max(0, indiceActual.value - centro),
    total.value - maximo.value
  );
});

const visibles = computed(() =>
  props.pasos.slice(inicio.value, inicio.value + maximo.value).map((paso, i) => ({
    ...paso,
    numero: inicio.value + i + 1,
  }))
);

const completado = computed(
  () =>
    total.value > 0 &&
    props.pasos.every((paso) => paso.estado === "completado")
);

const resumen = computed(() => {
  if (!total.value) return "Sin pasos registrados";
  if (completado.value) return "Proceso completado";

  const actual = indiceActual.value >= 0 ? indiceActual.value + 1 : 1;
  const desde = inicio.value + 1;
  const hasta = inicio.value + maximo.value;

  if (total.value > maximo.value) {
    return `Paso ${actual} de ${total.value} · mostrando ${desde}–${hasta}`;
  }
  return `Paso ${actual} de ${total.value}`;
});
</script>

<template>
  <div class="linea" role="group" :aria-label="etiqueta">
    <p class="linea__resumen">{{ resumen }}</p>

    <ol v-if="visibles.length" class="linea__pasos">
      <li
        v-for="paso in visibles"
        :key="`${paso.numero}-${paso.etiqueta}`"
        class="linea__paso"
        :class="`linea__paso--${paso.estado}`"
        :aria-current="['actual', 'error'].includes(paso.estado) ? 'step' : undefined"
      >
        <span class="linea__punto" aria-hidden="true">
          <q-icon v-if="paso.estado === 'completado'" name="check" size="13px" />
          <q-icon v-else-if="paso.estado === 'error'" name="close" size="13px" />
          <span v-else>{{ paso.numero }}</span>
        </span>
        <span class="linea__texto" :title="paso.etiqueta">{{ paso.etiqueta }}</span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.linea {
  min-width: 0;
}

.linea__resumen {
  margin: 0 0 8px;
  font-size: 11px;
  color: var(--color-slate);
}

.linea__pasos {
  display: flex;
  margin: 0;
  padding: 0;
  list-style: none;
}

.linea__paso {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  text-align: center;
}

.linea__paso:not(:last-child)::after {
  content: "";
  position: absolute;
  top: 10px;
  left: 50%;
  width: 100%;
  height: 2px;
  background: var(--color-mist);
  z-index: 0;
}

.linea__paso--completado::after {
  background: var(--color-accent-strong);
}

.linea__punto {
  position: relative;
  z-index: 1;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 2px solid var(--color-mist);
  border-radius: var(--radius-full);
  background: var(--surface-panel);
  color: var(--color-slate);
  font-size: 10px;
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
}

.linea__paso--completado .linea__punto {
  border-color: var(--color-accent-strong);
  background: var(--color-accent-strong);
  color: #fff;
}

.linea__paso--actual .linea__punto {
  border-color: var(--color-accent-strong);
  color: var(--color-accent-strong);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-accent) 18%, transparent);
}

.linea__paso--error .linea__punto {
  border-color: var(--color-danger);
  background: var(--color-danger);
  color: #fff;
}

.linea__texto {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 6px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  font-size: 10px;
  line-height: 1.2;
  color: var(--color-slate);
}

.linea__paso--actual .linea__texto {
  color: var(--color-text-strong);
  font-weight: var(--font-weight-semibold);
}

.linea__paso--error .linea__texto {
  color: var(--color-danger);
  font-weight: var(--font-weight-semibold);
}

@media (prefers-reduced-motion: no-preference) {
  .linea__punto {
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease,
      box-shadow 0.2s ease;
  }
}
</style>
