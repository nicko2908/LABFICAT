<script setup>
defineProps({
  titulo: { type: String, required: true },
  subtitulo: { type: String, default: "" },
});
</script>

<template>
  <header class="encabezado-pagina">
    <div class="row items-center justify-between q-col-gutter-md">
      <div class="col-12 col-sm">
        <h1 class="titulo-vista">{{ titulo }}</h1>
        <p v-if="subtitulo" class="encabezado-pagina__subtitulo">
          {{ subtitulo }}
        </p>
      </div>

      <div class="col-12 col-sm-auto">
        <slot name="acciones" />
      </div>
    </div>

    <hr class="linea-titulo" />
  </header>
</template>

<style scoped lang="scss">
.encabezado-pagina {
  margin-bottom: 24px;

  &__subtitulo {
    font-size: 14px;
    color: #616161;
    margin: 4px 0 0;
  }
}
</style>
