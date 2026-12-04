<script setup>
defineProps({
  valor: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  etiqueta: { type: String, required: true },
  valorTexto: { type: String, default: "" },
  color: { type: String, default: "var(--color-accent-strong)" },
});
</script>

<template>
  <div class="metrica">
    <div class="metrica__cabecera">
      <span class="metrica__etiqueta">{{ etiqueta }}</span>
      <strong class="metrica__valor">
        {{ valorTexto || `${Math.round(valor)}%` }}
      </strong>
    </div>

    <progress
      class="metrica__barra"
      :value="valor"
      :max="max"
      :aria-label="etiqueta"
      :aria-valuetext="valorTexto || undefined"
      :style="{ '--barra-color': color }"
    />
  </div>
</template>

<style scoped>
.metrica {
  display: grid;
  gap: 6px;
}

.metrica__cabecera {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.metrica__etiqueta {
  font-size: var(--text-caption);
  color: var(--color-slate);
}

.metrica__valor {
  font-size: var(--text-caption);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-strong);
  font-variant-numeric: tabular-nums;
}

.metrica__barra {
  appearance: none;
  display: block;
  inline-size: 100%;
  block-size: 6px;
  border: 0 solid;
  border-radius: var(--radius-full);
  overflow: clip;
  background: var(--color-mist);
  box-shadow: inset 0 1px 2px rgb(0 0 0 / 6%);
}

.metrica__barra::-webkit-progress-bar {
  background: transparent;
}

.metrica__barra::-webkit-progress-value {
  background: var(--barra-color);
  border-radius: var(--radius-full);
}

.metrica__barra::-moz-progress-bar {
  background: var(--barra-color);
  border-radius: var(--radius-full);
}

@media (prefers-reduced-motion: no-preference) {
  .metrica__barra::-webkit-progress-value {
    transition: inline-size 0.3s ease;
  }

  .metrica__barra::-moz-progress-bar {
    transition: inline-size 0.3s ease;
  }
}
</style>
