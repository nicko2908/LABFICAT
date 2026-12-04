<script setup>
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";

import AlertaFormulario from "@/components/Common/AlertaFormulario.vue";
import CampoContrasena from "@/components/Forms/CampoContrasena.vue";
import AuthLayout from "@/layouts/AuthLayout.vue";
import { useNotificar } from "@/composables/useNotificar";
import { consumirRecuperacion } from "@/services/auth.service";
import { LIMITES } from "@/utils/contrato";
import { mensajeError } from "@/utils/errores";
import { igualA, minimo, requerido, requeridoCon } from "@/utils/reglas";

const route = useRoute();
const { notificarOk, notificarError } = useNotificar();

const formulario = ref({
  codigo: String(route.query.codigo || route.query.token || ""),
  nueva: "",
  confirmacion: "",
});
const cargando = ref(false);
const errorFormulario = ref("");
const exito = ref(false);

watch(
  formulario,
  () => {
    errorFormulario.value = "";
  },
  { deep: true }
);

const cumpleLongitud = computed(
  () => formulario.value.nueva.length >= LIMITES.contrasenaMinima
);

/** Puntaje informativo: no bloquea el envio, solo orienta al usuario. */
const fortaleza = computed(() => {
  const valor = formulario.value.nueva;
  let puntos = 0;
  if (valor.length >= LIMITES.contrasenaMinima) puntos += 1;
  if (valor.length >= 12) puntos += 1;
  if (/[a-z]/.test(valor) && /[A-Z]/.test(valor)) puntos += 1;
  if (/\d/.test(valor) && /[^A-Za-z0-9]/.test(valor)) puntos += 1;
  return puntos;
});

const etiquetaFortaleza = computed(
  () => ["Muy debil", "Debil", "Media", "Buena", "Fuerte"][fortaleza.value]
);

async function restablecer() {
  errorFormulario.value = "";
  cargando.value = true;
  try {
    await consumirRecuperacion({
      codigo: formulario.value.codigo.trim(),
      nueva: formulario.value.nueva,
    });
    exito.value = true;
    notificarOk("Contraseña restablecida. Ya puedes iniciar sesión.");
  } catch (error) {
    errorFormulario.value = mensajeError(error);
    notificarError(error);
  } finally {
    cargando.value = false;
  }
}
</script>

<template>
  <AuthLayout
    sin-marca
    :titulo="éxito ? 'Contraseña actualizada' : 'Restablecer contraseña'"
    :subtitulo="
      éxito
        ? 'Tu cuenta ya tiene una nueva contraseña.'
        : 'Ingresa el código que recibiste por correo y define una nueva contraseña.'
    "
    :paso="éxito ? '' : 'Paso 2 de 2'"
    ancho="460px"
  >
    <div v-if="exito" class="auth-exito">
      <p role="status">
        Tu contraseña se actualizó correctamente. Ya puedes ingresar con tus
        nuevas credenciales.
      </p>

      <q-btn
        unelevated
        no-caps
        color="primary"
        size="md"
        class="full-width"
        label="Ir a iniciar sesión"
        :to="{ name: 'login' }"
      />
    </div>

    <template v-else>
      <AlertaFormulario
        :mensaje="errorFormulario"
        tipo="error"
        cerrable
        @cerrar="errorFormulario = ''"
      />

      <q-form greedy novalidate @submit.prevent="restablecer">
        <q-input
          v-model="formulario.codigo"
          outlined
          lazy-rules
          label="Código de recuperación"
          name="recovery-code"
          autocomplete="one-time-code"
          inputmode="numeric"
          pattern="[0-9]*"
          maxlength="8"
          enterkeyhint="next"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          required
          class="auth-token"
          :rules="[
            requerido('El código de recuperación es obligatorio'),
            (v) => /^\d{6,8}$/.test(String(v).trim()) || 'El código debe tener entre 6 y 8 dígitos numéricos',
          ]"
        >
          <template #prepend>
            <q-icon name="pin" aria-hidden="true" />
          </template>
          <template #hint>
            Ingresa el código de 6 dígitos que enviamos a tu correo electrónico.
          </template>
        </q-input>

        <p class="auth-vigencia">
          El código vence {{ LIMITES.recuperacionTokenMinutos }} minutos después
          de solicitarlo. Si ya expiró,
          <router-link :to="{ name: 'recuperar' }">solicita uno nuevo</router-link>.
        </p>

        <CampoContrasena
          v-model="formulario.nueva"
          label="Nueva contraseña"
          name="new-password"
          autocomplete="new-password"
          enterkeyhint="next"
          class="q-mt-md"
          descrito-por="restablecer-requisitos restablecer-fortaleza"
          :rules="[
            requeridoCon('La nueva contraseña es obligatoria'),
            minimo(LIMITES.contrasenaMinima, 'La nueva contraseña'),
          ]"
        />

        <div id="restablecer-requisitos" class="auth-requisitos">
          <p class="auth-requisitos__item" :class="{ 'auth-requisitos__item--ok': cumpleLongitud }">
            <q-icon
              :name="cumpleLongitud ? 'check_circle' : 'radio_button_unchecked'"
              size="16px"
              aria-hidden="true"
            />
            <span>Mínimo {{ LIMITES.contrasenaMinima }} caracteres</span>
          </p>
          <p class="auth-requisitos__sugerencia">
            Una mezcla de mayúsculas, minúsculas, números y símbolos es más
            segura.
          </p>
        </div>

        <div
          v-if="formulario.nueva"
          id="restablecer-fortaleza"
          class="auth-fortaleza"
          :data-nivel="fortaleza"
        >
          <div class="auth-fortaleza__barras" aria-hidden="true">
            <span
              v-for="nivel in 4"
              :key="nivel"
              class="auth-fortaleza__barra"
              :class="{ 'auth-fortaleza__barra--activa': fortaleza >= nivel }"
            />
          </div>
          <span class="auth-fortaleza__texto">Seguridad: {{ etiquetaFortaleza }}</span>
        </div>

        <CampoContrasena
          v-model="formulario.confirmacion"
          label="Confirmar nueva contraseña"
          name="confirm-password"
          autocomplete="new-password"
          enterkeyhint="done"
          class="q-mt-md"
          :rules="[requeridoCon('La confirmación es obligatoria'), igualA(() => formulario.nueva)]"
        />

        <q-btn
          unelevated
          no-caps
          type="submit"
          color="primary"
          size="md"
          class="full-width auth-submit"
        label="Restablecer contraseña"
          :loading="cargando"
        />
      </q-form>

      <div class="auth-pie">
        <q-btn
          flat
          dense
          no-caps
          color="primary"
          label="Solicitar un código nuevo"
          :to="{ name: 'recuperar' }"
        />
        <q-btn
          flat
          dense
          no-caps
          color="primary"
          label="Volver al inicio de sesión"
          :to="{ name: 'login' }"
        />
      </div>
    </template>
  </AuthLayout>
</template>

<style scoped>
.auth-token :deep(.q-field__native) {
  font-family: var(--font-google-sans-code);
  letter-spacing: 0.04em;
}

.auth-requisitos {
  margin-top: 10px;
}

.auth-requisitos__item {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: var(--text-caption);
  color: var(--color-slate);
}

.auth-requisitos__item--ok {
  color: var(--color-accent-strong);
}

.auth-requisitos__sugerencia {
  margin: 4px 0 0 22px;
  font-size: var(--text-caption);
  line-height: 1.5;
  color: var(--color-slate);
}

.auth-fortaleza {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
}

.auth-fortaleza__barras {
  display: flex;
  flex: 1;
  gap: 4px;
}

.auth-fortaleza__barra {
  height: 5px;
  flex: 1;
  border-radius: var(--radius-full);
  background: var(--color-mist);
  transition: background-color 0.2s ease;
}

.auth-fortaleza[data-nivel="1"] .auth-fortaleza__barra--activa,
.auth-fortaleza[data-nivel="2"] .auth-fortaleza__barra--activa {
  background: var(--sena-amarillo);
}

.auth-fortaleza[data-nivel="3"] .auth-fortaleza__barra--activa {
  background: var(--color-accent);
}

.auth-fortaleza[data-nivel="4"] .auth-fortaleza__barra--activa {
  background: var(--color-accent-strong);
}

.auth-fortaleza__texto {
  font-size: var(--text-caption);
  color: var(--color-slate);
  white-space: nowrap;
}

.auth-submit {
  margin-top: 20px;
  min-height: 48px;
}

.auth-pie {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px;
  margin-top: 20px;
}

.auth-exito p {
  margin: 0 0 20px;
  color: var(--color-slate);
  font-size: var(--text-body-sm);
  line-height: 1.6;
}

@media (prefers-reduced-motion: reduce) {
  .auth-fortaleza__barra {
    transition: none;
  }
}
</style>
