<script setup>
import { RouterLink } from "vue-router";

defineProps({
  kpis: { type: Array, default: () => [] },
});
</script>

<template>
  <div class="kpi-strip">
    <component
      :is="kpi.ruta ? RouterLink : 'div'"
      v-for="kpi in kpis"
      :key="kpi.etiqueta"
      v-bind="kpi.ruta ? { to: { name: kpi.ruta } } : {}"
      class="kpi"
      :class="{ 'kpi--link': kpi.ruta }"
    >
      <div class="kpi__icono" :style="{ color: kpi.color }" aria-hidden="true">
        <q-icon :name="kpi.icono" size="20px" />
      </div>
      <div class="kpi__texto">
        <span class="kpi__etiqueta">{{ kpi.etiqueta }}</span>
        <strong class="kpi__valor">{{ kpi.valor }}</strong>
        <span class="kpi__detalle">{{ kpi.detalle }}</span>
      </div>
    </component>
  </div>
</template>

<style scoped>
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 1px;
  overflow: hidden;
  border: 1px solid var(--color-mist);
  border-radius: var(--radius-xl);
  background: var(--color-mist);
}

.kpi {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
  padding: 18px 20px;
  background: var(--surface-panel);
  color: inherit;
  text-decoration: none;
}

.kpi--link:hover {
  background: var(--color-bone);
}

.kpi__icono {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--surface-nested);
}

.kpi__texto {
  display: grid;
  min-width: 0;
}

.kpi__etiqueta {
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-slate);
}

.kpi__valor {
  margin-top: 2px;
  font-size: 28px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-strong);
}

.kpi__detalle {
  margin-top: 2px;
  overflow: hidden;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color-slate);
}

@media (width < 600px) {
  .kpi {
    padding: 14px 16px;
  }

  .kpi__valor {
    font-size: 24px;
  }
}
</style>
