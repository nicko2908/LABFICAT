<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";

import EncabezadoPagina from "@/components/Encabezados/EncabezadoPagina.vue";
import LoadingBlock from "@/components/Common/LoadingBlock.vue";
import EmptyState from "@/components/Common/EmptyState.vue";
import { useConfirmar } from "@/composables/useConfirmar";
import { useNotificar } from "@/composables/useNotificar";
import * as clientesService from "@/services/clientes.service";
import { formatDate } from "@/utils/formatDate";

const route = useRoute();
const { confirmar } = useConfirmar();
const { notificarOk, notificarError } = useNotificar();

const cargando = ref(true);
const error = ref(false);
const procesando = ref(false);
const cliente = ref(null);

const usuario = computed(() => cliente.value?.usuario || null);
const activo = computed(() => Boolean(usuario.value?.activo));

const nombre = computed(
  () =>
    [usuario.value?.nombres, usuario.value?.apellidos].filter(Boolean).join(" ").trim() ||
    "-"
);

onMounted(async () => {
  await cargar();
});

async function cargar() {
  cargando.value = true;
  error.value = false;
  try {
    const respuesta = await clientesService.obtener(route.params.id);
    cliente.value = respuesta.datos;
  } catch (err) {
    error.value = true;
    notificarError(err);
  } finally {
    cargando.value = false;
  }
}

async function cambiarEstado() {
  const desactivar = activo.value;
  const confirmado = await confirmar({
    titulo: desactivar ? "Desactivar cliente" : "Reactivar cliente",
    mensaje: desactivar
      ? "El cliente no podrá iniciar sesión mientras esté inactivo."
      : "El cliente podrá volver a iniciar sesión.",
    textoOk: desactivar ? "Desactivar" : "Reactivar",
    color: desactivar ? "negative" : "positive",
  });
  if (!confirmado) return;

  procesando.value = true;
  try {
    if (desactivar) await clientesService.desactivar(cliente.value._id);
    else await clientesService.reactivar(cliente.value._id);
    notificarOk(desactivar ? "Cliente desactivado." : "Cliente reactivado.");
    await cargar();
  } catch (err) {
    notificarError(err);
  } finally {
    procesando.value = false;
  }
}
</script>

<template>
  <q-page class="contenedor-app">
    <EncabezadoPagina
      titulo="Detalle de cliente"
      :subtitulo="nombre"
    >
      <template #acciones>
        <q-btn
          flat
          no-caps
          color="primary"
          icon="arrow_back"
          label="Volver"
          :to="{ name: 'clientes' }"
          class="q-mr-sm"
        />
        <q-btn
          v-if="cliente"
          :outline="activo"
          :unelevated="!activo"
          no-caps
          :color="activo ? 'negative' : 'positive'"
          :icon="activo ? 'person_off' : 'person_add'"
          :label="activo ? 'Desactivar' : 'Reactivar'"
          :loading="procesando"
          @click="cambiarEstado"
        />
      </template>
    </EncabezadoPagina>

    <LoadingBlock v-if="cargando" />

    <EmptyState
      v-else-if="error || !cliente"
      titulo="No se pudo cargar el cliente"
      detalle="Verifica que el cliente exista."
      icono="error_outline"
    >
      <template #acciones>
        <q-btn flat no-caps color="primary" label="Reintentar" @click="cargar" />
      </template>
    </EmptyState>

    <div v-else class="row q-col-gutter-lg">
      <div class="col-12 col-lg-6">
        <q-card flat tag="article" class="tarjeta cliente-detalle__tarjeta">
          <div class="section-box__title">
            Datos de la cuenta
          </div>

          <div class="q-pa-md row q-col-gutter-md">
            <div class="col-12 col-sm-6">
              <div class="data-label">Nombres</div>
              <div class="data-value">{{ usuario?.nombres || "-" }}</div>
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Apellidos</div>
              <div class="data-value">{{ usuario?.apellidos || "-" }}</div>
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Documento</div>
              <div class="data-value">
                {{ usuario?.tipo_documento || "-" }} {{ usuario?.numero_documento || "" }}
              </div>
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Correo</div>
              <div class="data-value">{{ usuario?.correo || "-" }}</div>
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Estado</div>
              <q-badge :color="activo ? 'positive' : 'grey-6'" :label="activo ? 'Activo' : 'Inactivo'" />
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Tipo de cliente</div>
              <div class="data-value">{{ cliente.tipo_cliente || "-" }}</div>
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Tipología</div>
              <div class="data-value">{{ cliente.tipologia?.nombre || "-" }}</div>
            </div>
            <div class="col-12 col-sm-6">
              <div class="data-label">Registrado</div>
              <div class="data-value">{{ formatDate(cliente.createdAt) }}</div>
            </div>
          </div>
        </q-card>

      </div>

      <div class="col-12 col-lg-6">
        <q-card flat tag="article" class="tarjeta cliente-detalle__tarjeta">
          <div class="section-box__title">Datos de contacto</div>

          <div class="q-pa-md row q-col-gutter-md">
            <div class="col-12 col-md-6">
              <div class="data-label">Teléfono</div>
              <div class="data-value">{{ cliente.telefono || "-" }}</div>
            </div>
            <div class="col-12 col-md-6">
              <div class="data-label">Razón social</div>
              <div class="data-value">{{ cliente.razon_social || "-" }}</div>
            </div>
            <div class="col-12 col-md-6">
              <div class="data-label">NIT</div>
              <div class="data-value">{{ cliente.nit || "-" }}</div>
            </div>
            <div class="col-12 col-md-6">
              <div class="data-label">Cargo</div>
              <div class="data-value">{{ cliente.cargo || "-" }}</div>
            </div>
            <div class="col-12">
              <div class="data-label">Persona de contacto</div>
              <div class="data-value">{{ cliente.persona_contacto || "-" }}</div>
            </div>
            <div class="col-12">
              <div class="data-label">Dirección</div>
              <div class="data-value">{{ cliente.direccion || "-" }}</div>
            </div>
            <div class="col-12 col-md-6">
              <div class="data-label">Ciudad</div>
              <div class="data-value">{{ cliente.ciudad || "-" }}</div>
            </div>
            <div class="col-12 col-md-6">
              <div class="data-label">Departamento</div>
              <div class="data-value">{{ cliente.departamento || "-" }}</div>
            </div>
          </div>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<style scoped>
.cliente-detalle__tarjeta {
  min-height: 100%;
}
</style>
