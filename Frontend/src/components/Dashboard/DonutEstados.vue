<script setup>
import { computed } from "vue";

const props = defineProps({
  datos: { type: Array, default: () => [] },
  total: { type: Number, default: 0 },
  etiquetaCentro: { type: String, default: "Total" },
});

const numero = new Intl.NumberFormat("es-CO");

const totalReal = computed(
  () =>
    Number(props.total) ||
    props.datos.reduce((suma, item) => suma + Number(item.total || 0), 0)
);

const segmentos = computed(() => {
  if (!totalReal.value) return [];
  let acumulado = 0;
  return props.datos
    .filter((item) => Number(item.total) > 0)
    .map((item) => {
      const inicio = (acumulado / totalReal.value) * 100;
      acumulado += Number(item.total);
      const fin = (acumulado / totalReal.value) * 100;
      return { ...item, inicio, fin };
    });
});

const gradiente = computed(() => {
  if (!segmentos.value.length) return "var(--color-mist)";
  return `conic-gradient(${segmentos.value
    .map((item) => `${item.color} ${item.inicio}% ${item.fin}%`)
    .join(", ")})`;
});

function porcentaje(item) {
  if (!totalReal.value) return 0;
  return Math.round((Number(item.total) / totalReal.value) * 100);
}

const resumen = computed(() =>
  props.datos
    .map((item) => `${item.etiqueta}: ${item.total} (${porcentaje(item)}%)`)
    .join(", ")
);
</script>

<template>
  <div class="donut-contenedor">
    <p v-if="!datos.length || !totalReal" class="donut__vacio">
      Sin datos para mostrar.
    </p>

    <div v-else class="donut">
      <div
        class="donut__grafico"
        :style="{ background: gradiente }"
        role="img"
        :aria-label="`Distribución: ${resumen}`"
      >
        <div class="donut__centro">
          <strong>{{ numero.format(totalReal) }}</strong>
          <span>{{ etiquetaCentro }}</span>
        </div>
      </div>

      <ul class="donut__leyenda" aria-label="Detalle de la distribución">
        <li v-for="item in datos" :key="item.etiqueta">
          <span class="donut__punto" :style="{ background: item.color }" />
          <span class="donut__nombre" :title="item.etiqueta">{{ item.etiqueta }}</span>
          <span class="donut__total">{{ numero.format(item.total) }}</span>
          <span class="donut__pct">{{ porcentaje(item) }}%</span>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.donut-contenedor {
  container-type: inline-size;
}

.donut {
  display: grid;
  grid-template-columns: minmax(132px, 176px) minmax(0, 1fr);
  gap: 24px;
  align-items: center;
}

.donut__grafico {
  position: relative;
  width: 100%;
  max-width: 176px;
  aspect-ratio: 1;
  border-radius: var(--radius-full);
  justify-self: center;
}

.donut__centro {
  position: absolute;
  inset: 18%;
  display: grid;
  place-content: center;
  text-align: center;
  background: var(--surface-panel);
  border-radius: var(--radius-full);
}

.donut__centro strong {
  font-size: 24px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-strong);
}

.donut__centro span {
  margin-top: 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-slate);
}

.donut__leyenda {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
  min-width: 0;
}

.donut__leyenda li {
  display: grid;
  grid-template-columns: 10px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.donut__punto {
  width: 10px;
  height: 10px;
  border-radius: var(--radius-full);
}

.donut__nombre {
  overflow: hidden;
  color: var(--color-slate);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.donut__total {
  font-weight: var(--font-weight-bold);
  color: var(--color-text-strong);
  font-variant-numeric: tabular-nums;
}

.donut__pct {
  min-width: 38px;
  text-align: right;
  color: var(--color-slate);
  font-variant-numeric: tabular-nums;
}

.donut__vacio {
  margin: 0;
  padding: 24px 0;
  text-align: center;
  font-size: var(--text-body-sm);
  color: var(--color-slate);
}

@container (width < 460px) {
  .donut {
    grid-template-columns: 1fr;
    justify-items: center;
  }

  .donut__leyenda {
    width: 100%;
  }
}
</style>
