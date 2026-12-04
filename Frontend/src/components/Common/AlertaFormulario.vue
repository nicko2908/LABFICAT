<script setup>
import { computed } from "vue";

const props = defineProps({
  mensaje: { type: String, default: "" },
  tipo: {
    type: String,
    default: "error",
    validator: (valor) => ["error", "info", "exito"].includes(valor),
  },
  cerrable: { type: Boolean, default: false },
});

const emit = defineEmits(["cerrar"]);

const icono = computed(
  () =>
    ({
      error: "error",
      info: "info",
      exito: "check_circle",
    })[props.tipo]
);
</script>

<template>
  <div
    v-if="mensaje"
    class="alerta"
    :class="`alerta--${tipo}`"
    :role="tipo === 'error' ? 'alert' : 'status'"
  >
    <q-icon :name="icono" size="20px" aria-hidden="true" />

    <p class="alerta__texto">{{ mensaje }}</p>

    <q-btn
      v-if="cerrable"
      flat
      dense
      round
      size="sm"
      type="button"
      icon="close"
      aria-label="Cerrar aviso"
      class="alerta__cerrar"
      @click="emit('cerrar')"
    />
  </div>
</template>

<style scoped>
.alerta {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  margin-bottom: 20px;
  border: 1px solid;
  border-radius: var(--radius-lg);
  font-size: var(--text-body-sm);
  line-height: 1.45;
}

.alerta__texto {
  flex: 1;
  margin: 0;
}

.alerta__cerrar {
  flex: 0 0 auto;
  margin: -4px -6px -4px 0;
}

.alerta--error {
  color: var(--color-danger);
  background: color-mix(in srgb, var(--color-danger) 7%, var(--surface-panel));
  border-color: color-mix(in srgb, var(--color-danger) 28%, transparent);
}

.alerta--info {
  color: var(--color-text-strong);
  background: color-mix(in srgb, var(--sena-azul-claro) 14%, var(--surface-panel));
  border-color: color-mix(in srgb, var(--sena-azul-claro) 45%, transparent);
}

.alerta--exito {
  color: var(--color-accent-strong);
  background: color-mix(in srgb, var(--color-success) 7%, var(--surface-panel));
  border-color: color-mix(in srgb, var(--color-success) 26%, transparent);
}
</style>
