<script setup>
import { computed, onMounted, ref } from "vue";

import EncabezadoPagina from "@/components/Encabezados/EncabezadoPagina.vue";
import LoadingBlock from "@/components/Common/LoadingBlock.vue";
import CampoContrasena from "@/components/Forms/CampoContrasena.vue";
import { useNotificar } from "@/composables/useNotificar";
import { cambiarContrasena, obtenerPerfil } from "@/services/auth.service";
import { useAuthStore } from "@/store/Auth";
import { formatDate } from "@/utils/formatDate";
import { LIMITES } from "@/utils/contrato";
import { igualA, minimo, requerido } from "@/utils/reglas";
import { etiquetaRol } from "@/utils/roles";

const auth = useAuthStore();
const { notificarOk, notificarError } = useNotificar();

const cargando = ref(true);
const guardando = ref(false);
const perfil = ref({ usuario: null, cliente: null });
const formulario = ref({ actual: "", nueva: "", confirmacion: "" });

const rol = computed(() => {
  const valor = perfil.value.usuario?.rol;
  return valor?.nombre || valor || "-";
});

const tipoCliente = computed(() => perfil.value.cliente?.tipo_cliente || "-");
const cambioObligatorio = computed(
  () => perfil.value.usuario?.debe_cambiar_contrasena === true
);

onMounted(cargar);

async function cargar() {
  cargando.value = true;
  try {
    const respuesta = await obtenerPerfil();
    perfil.value = respuesta.datos;
    auth.actualizarPerfil(respuesta.datos);
  } catch (error) {
    notificarError(error);
  } finally {
    cargando.value = false;
  }
}

async function actualizarContrasena() {
  guardando.value = true;
  try {
    await cambiarContrasena({
      actual: formulario.value.actual,
      nueva: formulario.value.nueva,
    });
    perfil.value.usuario.debe_cambiar_contrasena = false;
    auth.actualizarPerfil({ usuario: perfil.value.usuario });
    notificarOk("Contraseña actualizada correctamente");
    formulario.value = { actual: "", nueva: "", confirmacion: "" };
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
      titulo="Mi perfil"
      subtitulo="Datos de la cuenta y seguridad"
    />

    <LoadingBlock v-if="cargando" />

    <div v-else class="row q-col-gutter-lg">
      <div class="col-12 col-lg-7">
        <q-card flat class="tarjeta">
          <div class="section-box__title">
            Datos de la cuenta
          </div>

          <div class="q-pa-md row q-col-gutter-md">
            <div class="col-12 col-sm-6">
              <div class="data-label">Nombres</div>
              <div class="data-value">{{ perfil.usuario?.nombres || "-" }}</div>
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Apellidos</div>
              <div class="data-value">{{ perfil.usuario?.apellidos || "-" }}</div>
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Correo</div>
              <div class="data-value">{{ perfil.usuario?.correo || "-" }}</div>
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Documento</div>
              <div class="data-value">
                {{ perfil.usuario?.tipo_documento || "-" }}
                {{ perfil.usuario?.numero_documento || "" }}
              </div>
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Rol</div>
              <div class="data-value">{{ etiquetaRol(rol) || "-" }}</div>
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Ultimo acceso</div>
              <div class="data-value">{{ formatDate(perfil.usuario?.ultimoAcceso) }}</div>
            </div>
          </div>

          <template v-if="perfil.cliente">
            <q-separator />
            <div class="q-pa-md">
              <div class="text-subtitle2 text-weight-bold q-mb-sm">Perfil de cliente</div>
              <div class="row q-col-gutter-md">
                <div class="col-12 col-sm-6">
                  <div class="data-label">Tipo de cliente</div>
                  <div class="data-value">{{ tipoCliente }}</div>
                </div>
                <div class="col-12 col-sm-6">
                  <div class="data-label">Tipologia</div>
                  <div class="data-value">{{ perfil.cliente?.tipologia?.nombre || "-" }}</div>
                </div>
                <div class="col-12 col-sm-6">
                  <div class="data-label">Telefono</div>
                  <div class="data-value">{{ perfil.cliente?.telefono || "-" }}</div>
                </div>
                <div class="col-12 col-sm-6">
                  <div class="data-label">Ciudad</div>
                  <div class="data-value">{{ perfil.cliente?.ciudad || "-" }}</div>
                </div>
                <div class="col-12">
                  <div class="data-label">Direccion</div>
                  <div class="data-value">{{ perfil.cliente?.direccion || "-" }}</div>
                </div>
              </div>
            </div>
          </template>
        </q-card>
      </div>

      <div class="col-12 col-lg-5">
        <q-card flat class="tarjeta">
          <div class="section-box__title">
            Cambiar contraseña
          </div>

          <q-banner v-if="cambioObligatorio" class="q-ma-md" rounded type="warning">
            Debes reemplazar la contraseña temporal para continuar usando el sistema.
          </q-banner>

          <q-form greedy novalidate class="q-pa-md" @submit.prevent="actualizarContrasena">
            <CampoContrasena
              v-model="formulario.actual"
              label="Contraseña actual *"
              name="current-password"
              autocomplete="current-password"
              :rules="[requerido('La contraseña actual')]"
            />
            <CampoContrasena
              v-model="formulario.nueva"
              label="Nueva contraseña *"
              name="new-password"
              autocomplete="new-password"
              class="q-mt-md"
              :rules="[requerido('La nueva contraseña'), minimo(LIMITES.contrasenaMinima, 'La nueva contraseña')]"
            />
            <CampoContrasena
              v-model="formulario.confirmacion"
              label="Confirmar nueva contraseña *"
              name="confirm-new-password"
              autocomplete="new-password"
              class="q-mt-md"
              :rules="[requerido('La confirmación'), igualA(() => formulario.nueva)]"
            />

            <q-btn
              unelevated
              no-caps
              type="submit"
              color="primary"
              class="full-width q-mt-lg"
              label="Actualizar contraseña"
              :loading="guardando"
            />
          </q-form>
        </q-card>
      </div>
    </div>
  </q-page>
</template>
