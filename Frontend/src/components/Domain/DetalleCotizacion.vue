<script setup>
import { computed } from "vue";

import EstadoChip from "@/components/Common/EstadoChip.vue";
import { formatDate, formatFechaValidez, fechaValidezNoPasada } from "@/utils/formatDate";
import { formatMoney } from "@/utils/formatMoney";

const props = defineProps({
  cotizacion: { type: Object, required: true },
});

const codigo = computed(() => {
  const c = props.cotizacion;
  return c.codigo_completo || `${c.codigo_cotizacion || "-"}V${c.version || 1}`;
});

/**
 * Las cotizaciones nuevas usan items[]; las legadas solo detalle[] plano.
 */
const items = computed(() => {
  const c = props.cotizacion;
  if (Array.isArray(c.items) && c.items.length > 0) return c.items;
  if (Array.isArray(c.detalle) && c.detalle.length > 0) {
    return [{ numero: 1, descripcion_muestra: null, detalle: c.detalle }];
  }
  return [];
});

const total = computed(() => Number(props.cotizacion.valor_total) || 0);

const estaVencida = computed(
  () =>
    props.cotizacion.estado === "PENDIENTE" &&
    !fechaValidezNoPasada(props.cotizacion.fecha_validez)
);

function subtotalLinea(linea) {
  return (Number(linea.cantidad) || 0) * (Number(linea.tarifa_aplicada) || 0);
}

function subtotalItem(item) {
  return (item.detalle || []).reduce((suma, linea) => suma + subtotalLinea(linea), 0);
}
</script>

<template>
  <div class="detalle-cotizacion row q-col-gutter-lg">
    <div class="col-12 col-lg-8">
      <q-card flat class="tarjeta">
        <div class="section-box__title">
          Información general
        </div>

        <div class="q-pa-md row q-col-gutter-md">
          <div class="col-12 col-sm-6">
            <div class="data-label">Cotización</div>
            <div class="data-value">{{ codigo }}</div>
          </div>
          <div class="col-12 col-sm-6">
            <div class="data-label">Estado</div>
            <EstadoChip :estado="cotizacion.estado" />
          </div>
          <div class="col-12 col-sm-6">
            <div class="data-label">Solicitud</div>
            <div class="data-value">
              {{ cotizacion.solicitud?.codigo_solicitud || "-" }}
            </div>
          </div>
          <div class="col-12 col-sm-6">
            <div class="data-label">Fecha de emisión</div>
            <div class="data-value">{{ formatDate(cotizacion.fecha_emision) }}</div>
          </div>
          <div class="col-12 col-sm-6">
            <div class="data-label">Válida hasta</div>
            <div class="data-value">
              {{ cotizacion.fecha_validez ? formatFechaValidez(cotizacion.fecha_validez) : "Sin fecha definida" }}
              <q-badge v-if="estaVencida" color="warning" class="q-ml-sm">Vencida</q-badge>
            </div>
          </div>
          <div class="col-12 col-sm-6">
            <div class="data-label">Versión</div>
            <div class="data-value">V{{ cotizacion.version || 1 }}</div>
          </div>
        </div>
      </q-card>

      <q-card flat class="tarjeta q-mt-lg">
        <div class="section-box__title">Servicios cotizados</div>
        <div v-if="!items.length" class="q-pa-lg texto-suave">
          Esta cotización todavía no tiene ensayos registrados.
        </div>
        <section v-for="item in items" :key="item.numero" class="cotizacion-item">
          <div class="item-encabezado">
            <h3 class="item-titulo">Muestra {{ item.numero }}</h3>
            <p v-if="item.descripcion_muestra" class="item-descripcion">
              {{ item.descripcion_muestra }}
            </p>
          </div>
          <div class="ensayos-contenedor">
            <table class="ensayos-tabla">
              <caption class="visually-hidden">Ensayos de la muestra {{ item.numero }}</caption>
              <thead>
                <tr>
                  <th scope="col">Ensayo</th>
                  <th scope="col">Cantidad</th>
                  <th scope="col">Tarifa</th>
                  <th scope="col">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(linea, indice) in item.detalle" :key="indice">
                  <th scope="row">
                    <span v-if="linea.analisis?.codigo" class="ensayo-meta mono">{{ linea.analisis.codigo }}</span>
                    <span class="ensayo-nombre">{{ linea.analisis?.nombre || "Ensayo" }}</span>
                    <span v-if="linea.analisis?.unidades" class="ensayo-meta">{{ linea.analisis.unidades }}</span>
                  </th>
                  <td data-label="Cantidad">{{ linea.cantidad }}</td>
                  <td data-label="Tarifa">{{ formatMoney(linea.tarifa_aplicada) }}</td>
                  <td data-label="Subtotal" class="text-weight-semibold">{{ formatMoney(subtotalLinea(linea)) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-if="!item.detalle?.length" class="q-pa-md texto-suave">Sin ensayos registrados en esta muestra.</p>
          <div class="item-subtotal">
            <span>Subtotal de la muestra {{ item.numero }}</span>
            <strong>{{ formatMoney(subtotalItem(item)) }}</strong>
          </div>
        </section>
      </q-card>

      <q-card v-if="cotizacion.observaciones_propuesta" flat class="tarjeta q-mt-lg">
        <div class="section-box__title">Observaciones de la propuesta</div>
        <div class="q-pa-md texto-multilinea">{{ cotizacion.observaciones_propuesta }}</div>
      </q-card>
      <q-card v-if="cotizacion.motivo_rechazo" flat class="tarjeta q-mt-lg">
        <div class="section-box__title">Motivo de rechazo</div>
        <div class="q-pa-md texto-multilinea text-negative">{{ cotizacion.motivo_rechazo }}</div>
      </q-card>
    </div>

    <div class="col-12 col-lg-4">
      <q-card flat class="tarjeta">
        <div class="section-box__title">
          Resumen económico
        </div>
        <div class="q-pa-md">
          <div class="resumen-fila q-mb-md">
            <span class="texto-suave">Muestras cotizadas</span>
            <strong>{{ items.length }}</strong>
          </div>
          <div class="resumen-fila q-mb-md">
            <span class="texto-suave">Subtotal</span>
            <strong>{{ formatMoney(cotizacion.subtotal) }}</strong>
          </div>
          <q-separator />
          <div class="resumen-total q-pt-md">
            <span class="texto-suave">Total de la cotización</span>
            <strong>{{ formatMoney(total) }}</strong>
          </div>
        </div>
      </q-card>

      <slot name="extra" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.detalle-cotizacion {
  :deep(.tarjeta) {
    overflow: hidden;
  }

  :deep(.data-value) {
    overflow-wrap: anywhere;
  }
}

.cotizacion-item + .cotizacion-item {
  border-top: 1px solid var(--color-mist);
}

.item-encabezado {
  padding: var(--spacing-16);
}

.item-titulo {
  margin: 0;
  font-size: 1rem;
  font-weight: var(--font-weight-semibold);
}

.item-descripcion {
  margin: var(--spacing-8) 0 0;
  color: var(--color-slate);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.ensayos-contenedor {
  container-type: inline-size;
}

.ensayos-tabla {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;

  th, td {
    padding: var(--spacing-16);
    text-align: right;
    vertical-align: top;
    border-bottom: 1px solid var(--color-mist);
  }

  thead th {
    background: var(--surface-nested);
    color: var(--color-slate);
    font-weight: var(--font-weight-medium);
  }

  th:first-child {
    text-align: left;
  }

  tbody th {
    width: 44%;
    font-weight: var(--font-weight-medium);
    overflow-wrap: anywhere;
  }

  td {
    font-variant-numeric: tabular-nums;
  }
}

.ensayo-nombre, .ensayo-meta {
  display: block;
}

.ensayo-meta {
  color: var(--color-slate);
  font-size: 0.75rem;
}

.ensayo-nombre {
  margin-block: var(--spacing-8);
}

.item-subtotal, .resumen-fila {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--spacing-8);
  font-variant-numeric: tabular-nums;
}

.item-subtotal {
  padding: var(--spacing-16);
  background: var(--surface-nested);
  font-size: 0.875rem;
}

.resumen-total {
  display: grid;
  gap: var(--spacing-8);

  strong {
    font-size: 1.5rem;
    color: var(--color-text-strong);
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
}

.texto-multilinea {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

@container (width < 600px) {
  .ensayos-tabla {
    &, tbody, tr, th, td {
      display: block;
    }

    thead {
      display: none;
    }

    tbody th {
      width: auto;
      background: var(--surface-nested);
    }

    td {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: var(--spacing-8);
      padding-block: var(--spacing-8);
    }

    td::before {
      content: attr(data-label) ": ";
      color: var(--color-slate);
      font-weight: var(--font-weight-regular);
    }
  }
}
</style>
