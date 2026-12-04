<script setup>
import { ref } from "vue";

import EncabezadoPagina from "@/components/Encabezados/EncabezadoPagina.vue";
import CampoContrasena from "@/components/Forms/CampoContrasena.vue";
import { useNotificar } from "@/composables/useNotificar";
import { crearCoordinador } from "@/services/usuarios.service";
import {
  CAMPOS_TEXTO,
  LONGITUDES,
  normalizarCampos,
  normalizarCorreo,
} from "@/utils/contrato";
import { TIPOS_DOCUMENTO } from "@/utils/estados";
import {
  documento,
  esEmail,
  igualA,
  maximo,
  minimo,
  requerido,
  soloLetras,
} from "@/utils/reglas";

const { notificarError, notificarOk, notificarAdvertencia } = useNotificar();
const guardando = ref(false);
const formulario = ref(formularioInicial());

function formularioInicial() {
  return {
    nombres: "",
    apellidos: "",
    tipo_documento: "CC",
    numero_documento: "",
    correo: "",
    contrasena: "",
    confirmacion: "",
  };
}

async function guardar() {
  if (formulario.value.contrasena !== formulario.value.confirmacion) {
    notificarAdvertencia("La confirmación no coincide con la contraseña temporal");
    return;
  }

  const datos = normalizarCampos(formulario.value, CAMPOS_TEXTO.registro);
  datos.correo = normalizarCorreo(datos.correo);
  delete datos.confirmacion;

  guardando.value = true;
  try {
    await crearCoordinador(datos);
    notificarOk(
      "Cuenta creada. Comunica la contraseña temporal por un canal seguro."
    );
    formulario.value = formularioInicial();
  } catch (error) {
    notificarError(error);
  } finally {
    guardando.value = false;
  }
}
</script>

<template>
  <q-page class="contenedor-app">
    <EncabezadoPagina
      titulo="Crear cuenta de coordinador"
      subtitulo="Crea accesos administrativos para el equipo autorizado."
    />

    <div class="row">
      <div class="col-12 col-lg-8">
        <q-card flat class="tarjeta">
          <div class="section-box__title">Crear coordinador</div>

          <q-banner class="q-ma-md aviso-seguridad" rounded>
            La contraseña definida aquí es temporal. La nueva cuenta solo podrá
            cambiarla al iniciar sesión; compártela mediante un canal seguro.
          </q-banner>

          <q-form
            aria-labelledby="formulario-coordinador"
            greedy
            novalidate
            class="q-pa-md"
            @submit.prevent="guardar"
          >
            <h2 id="formulario-coordinador" class="sr-only">
              Datos de la nueva cuenta de coordinador
            </h2>

            <fieldset class="formulario-grupo">
              <legend>Datos personales</legend>
              <div class="row q-col-gutter-md">
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="formulario.nombres"
                    outlined
                    lazy-rules
                    label="Nombres *"
                    name="given-name"
                    autocomplete="given-name"
                    required
                    :maxlength="LONGITUDES.usuario.nombres"
                    :rules="[
                      requerido('Los nombres'),
                      soloLetras('Los nombres'),
                      maximo(LONGITUDES.usuario.nombres, 'Los nombres'),
                    ]"
                  />
                </div>
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="formulario.apellidos"
                    outlined
                    lazy-rules
                    label="Apellidos *"
                    name="family-name"
                    autocomplete="family-name"
                    required
                    :maxlength="LONGITUDES.usuario.apellidos"
                    :rules="[
                      requerido('Los apellidos'),
                      soloLetras('Los apellidos'),
                      maximo(LONGITUDES.usuario.apellidos, 'Los apellidos'),
                    ]"
                  />
                </div>
                <div class="col-12 col-sm-4">
                  <q-select
                    v-model="formulario.tipo_documento"
                    outlined
                    emit-value
                    map-options
                    label="Tipo de documento *"
                    :options="TIPOS_DOCUMENTO"
                    :rules="[requerido('El tipo de documento')]"
                  />
                </div>
                <div class="col-12 col-sm-8">
                  <q-input
                    v-model="formulario.numero_documento"
                    outlined
                    lazy-rules
                    label="Número de documento *"
                    name="documento"
                    inputmode="numeric"
                    autocomplete="off"
                    required
                    :maxlength="LONGITUDES.usuario.documentoMax"
                    :rules="[requerido('El número de documento'), documento()]"
                  />
                </div>
                <div class="col-12">
                  <q-input
                    v-model="formulario.correo"
                    outlined
                    lazy-rules
                    type="email"
                    label="Correo electrónico institucional *"
                    name="email"
                    autocomplete="email"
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
                  />
                </div>
              </div>
            </fieldset>

            <fieldset class="formulario-grupo q-mt-lg">
              <legend>Contraseña temporal</legend>
              <div class="row q-col-gutter-md">
                <div class="col-12 col-sm-6">
                  <CampoContrasena
                    v-model="formulario.contrasena"
                    label="Contraseña temporal *"
                    name="new-password"
                    autocomplete="new-password"
                    :rules="[
                      requerido('La contraseña temporal'),
                      minimo(8, 'La contraseña temporal'),
                    ]"
                  />
                </div>
                <div class="col-12 col-sm-6">
                  <CampoContrasena
                    v-model="formulario.confirmacion"
                    label="Confirmar contraseña temporal *"
                    name="confirm-new-password"
                    autocomplete="new-password"
                    :rules="[
                      requerido('La confirmación'),
                      igualA(() => formulario.contrasena),
                    ]"
                  />
                </div>
              </div>
            </fieldset>

            <q-btn
              unelevated
              no-caps
              type="submit"
              color="primary"
              class="q-mt-lg"
              label="Crear cuenta de coordinador"
              :loading="guardando"
            />
          </q-form>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<style scoped>
.aviso-seguridad {
  background: var(--surface-nested);
  border: 1px solid var(--color-mist);
  color: var(--color-ink);
}

.formulario-grupo {
  min-width: 0;
  margin: 0;
  padding: var(--spacing-16);
  border: 1px solid var(--color-mist);
  border-radius: var(--radius-md);
}

.formulario-grupo legend {
  padding-inline: var(--spacing-8);
  color: var(--color-ink);
  font-size: var(--text-body-sm);
  font-weight: var(--font-weight-bold);
}
</style>
