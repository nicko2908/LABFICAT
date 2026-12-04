<script setup>
import { onUnmounted, ref, watch } from "vue";

import AlertaFormulario from "@/components/Common/AlertaFormulario.vue";
import AuthLayout from "@/layouts/AuthLayout.vue";
import { useNotificar } from "@/composables/useNotificar";
import { solicitarRecuperacion } from "@/services/auth.service";
import { LIMITES, LONGITUDES } from "@/utils/contrato";
import { mensajeError } from "@/utils/errores";
import { esEmail, maximo, requerido } from "@/utils/reglas";

const { notificarOk, notificarError } = useNotificar();

const correo = ref("");
const cargando = ref(false);
const enviado = ref(false);
const errorFormulario = ref("");
const segundos = ref(0);

watch(correo, () => {
  errorFormulario.value = "";
});

let intervalo = null;

function iniciarEspera(duracion = 60) {
  segundos.value = duracion;
  clearInterval(intervalo);
  intervalo = setInterval(() => {
    segundos.value -= 1;
    if (segundos.value <= 0) {
      clearInterval(intervalo);
      intervalo = null;
    }
  }, 1000);
}

async function solicitar() {
  errorFormulario.value = "";
  cargando.value = true;
  try {
    await solicitarRecuperacion(correo.value.trim().toLowerCase());
    enviado.value = true;
    iniciarEspera(60);
    notificarOk("Si el correo existe, se enviaron las instrucciones.");
  } catch (error) {
    errorFormulario.value = mensajeError(error);
    notificarError(error);
  } finally {
    cargando.value = false;
  }
}

function cambiarCorreo() {
  enviado.value = false;
  errorFormulario.value = "";
  clearInterval(intervalo);
  intervalo = null;
  segundos.value = 0;
}

onUnmounted(() => clearInterval(intervalo));
</script>

<template>
  <AuthLayout
    sin-marca
    :titulo="envíado ? 'Revisa tu correo' : 'Recuperar contraseña'"
    :subtitulo="
      enviado
        ? `El código vence en ${LIMITES.recuperacionTokenMinutos} minutos y solo puede usarse una vez.`
        : `Escribe el correo de tu cuenta y te enviaremos un código de 6 dígitos válido durante ${LIMITES.recuperacionTokenMinutos} minutos.`
    "
    :paso="envíado ? '' : 'Paso 1 de 2'"
  >
    <template v-if="!enviado">
      <AlertaFormulario
        :mensaje="errorFormulario"
        tipo="error"
        cerrable
        @cerrar="errorFormulario = ''"
      />

      <q-form greedy novalidate @submit.prevent="solicitar">
        <q-input
          v-model="correo"
          outlined
          lazy-rules
          type="email"
          label="Correo electrónico"
          name="email"
          autocomplete="email"
          enterkeyhint="send"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          required
          :maxlength="LONGITUDES.usuario.correo"
          :rules="[
            requerido('El correo'),
            esEmail(),
            maximo(LONGITUDES.usuario.correo, 'El correo'),
          ]"
        >
          <template #prepend>
            <q-icon name="mail" aria-hidden="true" />
          </template>
        </q-input>

        <q-btn
          unelevated
          no-caps
          type="submit"
          color="primary"
          size="md"
          class="full-width auth-submit"
          label="Enviar instrucciones"
          :loading="cargando"
        />
      </q-form>

      <div class="auth-pie">
        <q-btn
          flat
          dense
          no-caps
          color="primary"
          label="Volver al inicio de sesión"
          :to="{ name: 'login' }"
        />
        <q-btn
          flat
          dense
          no-caps
          color="primary"
          label="Ya tengo token"
          :to="{ name: 'restablecer' }"
        />
      </div>
    </template>

    <div v-else class="auth-exito">
      <AlertaFormulario
        :mensaje="errorFormulario"
        tipo="error"
        cerrable
        @cerrar="errorFormulario = ''"
      />

      <p role="status">
        Si <strong>{{ correo }}</strong> está registrado, recibirás un código de 6 dígitos con
        vigencia limitada. Revisa también la carpeta de spam.
      </p>

      <p class="auth-vigencia">
        El código vence {{ LIMITES.recuperacionTokenMinutos }} minutos después de
        solicitarlo. Si no lo usas a tiempo, pide uno nuevo.
      </p>

      <q-btn
        unelevated
        no-caps
        color="primary"
        size="md"
        class="full-width"
        label="Reenviar código"
        :disable="segundos > 0"
        :loading="cargando"
        @click="solicitar"
      />

      <p class="auth-espera">
        {{
          segundos > 0
            ? `Puedes reenviar el código en ${segundos} segundos.`
            : "Ya puedes solicitar un nuevo código."
        }}
      </p>

      <div class="auth-pie">
        <q-btn
          flat
          dense
          no-caps
          color="primary"
          label="Cambiar correo"
          @click="cambiarCorreo"
        />
        <q-btn
          flat
          dense
          no-caps
          color="primary"
          label="Ya tengo código"
          :to="{ name: 'restablecer' }"
        />
      </div>
    </div>
  </AuthLayout>
</template>

<style scoped>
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

.auth-espera {
  margin: 12px 0 0;
  font-size: var(--text-caption);
  color: var(--color-slate);
  text-align: center;
}
</style>
