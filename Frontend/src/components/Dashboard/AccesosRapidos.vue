<script setup>
defineProps({
  accesos: { type: Array, default: () => [] },
});
</script>

<template>
  <q-list class="accesos" separator>
    <q-item
      v-for="acceso in accesos"
      :key="acceso.ruta"
      clickable
      class="acceso"
      role="listitem"
      :to="{ name: acceso.ruta }"
    >
      <q-item-section avatar>
        <div class="acceso__icono" :style="{ color: acceso.color }" aria-hidden="true">
          <q-icon :name="acceso.icono" size="20px" />
        </div>
      </q-item-section>

      <q-item-section>{{ acceso.titulo }}</q-item-section>

      <q-item-section side>
        <q-icon name="chevron_right" size="18px" color="grey-6" aria-hidden="true" />
      </q-item-section>
    </q-item>
  </q-list>
</template>

<style scoped>
.acceso {
  min-height: 52px;
  border-radius: 10px;
}

.acceso:hover {
  background: var(--color-pebble);
}

.acceso__icono {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--surface-nested);
}
</style>
