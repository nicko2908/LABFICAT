<script setup>
import { ref, watch } from "vue";
import { useRouter } from "vue-router";

import AlertaFormulario from "@/components/Common/AlertaFormulario.vue";
import CampoContrasena from "@/components/Forms/CampoContrasena.vue";
import AuthLayout from "@/layouts/AuthLayout.vue";
import { useNotificar } from "@/composables/useNotificar";
import { login } from "@/services/auth.service";
import { useAuthStore } from "@/store/Auth";
import { LONGITUDES } from "@/utils/contrato";
import { mensajeError } from "@/utils/errores";
import { esEmail, maximo, requerido, requeridoCon } from "@/utils/reglas";

const router = useRouter();
const auth = useAuthStore();
const { notificarOk, notificarError } = useNotificar();

const formulario = ref({ correo: "", contrasena: "" });
const cargando = ref(false);
const errorFormulario = ref("");
const esDesarrollo = import.meta.env.DEV;

watch(
  formulario,
  () => {
    errorFormulario.value = "";
  },
  { deep: true }
);

async function entrar() {
  errorFormulario.value = "";
  cargando.value = true;
  try {
    const respuesta = await login({
      correo: formulario.value.correo.trim().toLowerCase(),
      contrasena: formulario.value.contrasena,
    });
    auth.guardarSesion(respuesta.datos);
    notificarOk(`Bienvenido, ${auth.nombreUsuario}`);
    router.push({ name: "inicio" });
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
    titulo="Iniciar sesión"
    subtitulo="Ingresa con el correo registrado en LABFICAT."
  >
    <AlertaFormulario :mensaje="errorFormulario" tipo="error" cerrable @cerrar="errorFormulario = ''" />

    <q-form greedy novalidate @submit.prevent="entrar">
      <q-input
        v-model="formulario.correo"
        outlined
        lazy-rules
        type="email"
        label="Correo electrónico"
        name="email"
        autocomplete="username"
        enterkeyhint="next"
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

      <CampoContrasena
        v-model="formulario.contrasena"
        label="Contraseña"
        name="password"
        autocomplete="current-password"
        enterkeyhint="done"
        class="q-mt-md"
        :rules="[requeridoCon('La contraseña es obligatoria')]"
      />

      <div class="auth-enlace">
        <q-btn
          flat
          dense
          no-caps
          color="primary"
          label="Olvidé mi contraseña"
          :to="{ name: 'recuperar' }"
        />
      </div>

      <q-btn
        unelevated
        no-caps
        type="submit"
        color="primary"
        size="md"
        class="full-width auth-submit"
        label="Entrar"
        :loading="cargando"
      />
    </q-form>

    <div class="auth-secundario">
      <span class="texto-suave">¿Aún no tienes cuenta?</span>
      <q-btn
        flat
        dense
        no-caps
        color="primary"
        label="Crear cuenta"
        :to="{ name: 'registro' }"
      />
    </div>

    <div v-if="esDesarrollo" class="auth-dev">
      <div class="auth-dev__titulo">
        <q-icon name="code" size="16px" aria-hidden="true" />
        <span>Entorno de desarrollo</span>
      </div>
      <p class="auth-dev__texto">
        Usuario de prueba:
        <code>coordinador@sena.edu.co</code><br />
        Contraseña: <code>Labficat123*</code>
      </p>
    </div>
  </AuthLayout>
</template>

<style scoped>
.auth-enlace {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}

.auth-submit {
  margin-top: 12px;
  min-height: 48px;
}

.auth-secundario {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 2px;
  margin-top: 20px;
  font-size: var(--text-body-sm);
}

.auth-dev {
  margin-top: 28px;
  padding: 14px 16px;
  border: 1px dashed var(--color-mist);
  border-radius: var(--radius-lg);
  background: var(--surface-nested);
}

.auth-dev__titulo {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  font-size: var(--text-caption);
  font-weight: var(--font-weight-bold);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-slate);
}

.auth-dev__texto {
  margin: 0;
  font-size: var(--text-caption);
  line-height: 1.6;
  color: var(--color-slate);
}

.auth-dev code {
  color: var(--color-text-strong);
  font-family: var(--font-google-sans-code);
}
</style>
