<script setup>
import { computed, ref } from "vue";

const props = defineProps({
  modelValue: { type: String, default: "" },
  label: { type: String, required: true },
  /** `current-password` para ingresar, `new-password` para crear o cambiar. */
  autocomplete: { type: String, default: "current-password" },
  rules: { type: Array, default: () => [] },
  hint: { type: String, default: "" },
  maxlength: { type: [Number, String], default: undefined },
  enterkeyhint: { type: String, default: "done" },
  required: { type: Boolean, default: true },
  /** Atributo name estable para gestores de contraseñas. */
  name: { type: String, default: "" },
  /** IDs de textos de ayuda externos que describen el campo. */
  descritoPor: { type: String, default: "" },
});

const emit = defineEmits(["update:modelValue"]);

const visible = ref(false);

const modelo = computed({
  get: () => props.modelValue,
  set: (valor) => emit("update:modelValue", valor),
});

const etiquetaOjo = computed(() =>
  visible.value ? "Ocultar contraseña" : "Mostrar contraseña"
);
</script>

<template>
  <div class="campo-contrasena">
    <q-input
      v-model="modelo"
      outlined
      lazy-rules
      :type="visible ? 'text' : 'password'"
      :label="label"
      :name="name"
      :autocomplete="autocomplete"
      :maxlength="maxlength"
      :rules="rules"
      :hint="hint"
      :required="required"
      :enterkeyhint="enterkeyhint"
      :aria-describedby="descritoPor || null"
      autocapitalize="none"
      autocorrect="off"
      spellcheck="false"
    >
      <template #prepend>
        <q-icon name="lock" aria-hidden="true" />
      </template>

      <template #append>
        <q-btn
          flat
          dense
          round
          type="button"
          size="sm"
          class="campo-contrasena__ojo"
          :icon="visible ? 'visibility_off' : 'visibility'"
          :aria-label="etiquetaOjo"
          :aria-pressed="visible"
          @click="visible = !visible"
        />
      </template>
    </q-input>
  </div>
</template>

<style scoped>
.campo-contrasena__ojo {
  margin-inline-end: -10px;
}
</style>
