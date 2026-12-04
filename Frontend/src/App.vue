<script setup>
/**
 * App.vue — componente raiz.
 * Su unico trabajo es ceder el espacio al router. El layout lo decide
 * router/index.js.
 */
import { RouterView } from "vue-router";

import { enfocarTituloVista } from "@/utils/foco";
</script>

<template>
  <RouterView v-slot="{ Component, route }">
    <Transition name="vista" mode="out-in" @after-enter="enfocarTituloVista">
      <component :is="Component" :key="route.matched[0]?.path || route.path" />
    </Transition>
  </RouterView>
</template>
