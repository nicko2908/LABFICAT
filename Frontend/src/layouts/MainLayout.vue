<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { RouterView, useRoute, useRouter } from "vue-router";
import { io } from "socket.io-client";

import MarcaLogo from "@/components/Common/MarcaLogo.vue";
import { useNotificar } from "@/composables/useNotificar";
import { obtenerPerfil } from "@/services/auth.service";
import * as cotizaciones from "@/services/cotizaciones.service";
import * as pagos from "@/services/pagos.service";
import * as informes from "@/services/informes.service";
import * as reclamaciones from "@/services/reclamaciones.service";
import * as notificacionesService from "@/services/notificaciones.service";
import { useAuthStore } from "@/store/Auth";
import { useGeneralStore } from "@/store/General";
import { enfocarTituloVista } from "@/utils/foco";

const auth = useAuthStore();
const general = useGeneralStore();
const route = useRoute();
const router = useRouter();
const { notificarInfo, notificarAdvertencia } = useNotificar();

const dialogoSalir = ref(null);
const novedades = ref({});
const notificaciones = ref([]);
const noLeidas = ref(0);
let socket = null;

const TODOS = ["cliente", "coordinador", "analista"];

const seccionesMenu = [
  {
    titulo: "Principal",
    opciones: [
      { name: "inicio", titulo: "Inicio", icono: "space_dashboard", roles: TODOS },
    ],
  },
  {
    titulo: "Servicios",
    opciones: [
      { name: "mis-solicitudes", titulo: "Solicitudes", icono: "description", roles: ["cliente"] },
      { name: "mis-cotizaciones", titulo: "Cotizaciones", icono: "request_quote", roles: ["cliente"] },
      { name: "mis-cupones", titulo: "Cupones", icono: "confirmation_number", roles: ["cliente"] },
      { name: "mis-pagos", titulo: "Pagos", icono: "payments", roles: ["cliente"] },
      { name: "mis-muestras", titulo: "Muestras", icono: "science", roles: ["cliente"] },
      { name: "mis-informes", titulo: "Informes", icono: "summarize", roles: ["cliente"] },
      { name: "mis-reclamaciones", titulo: "Reclamaciones", icono: "report_problem", roles: ["cliente"] },
    ],
  },
  {
    titulo: "Comercial",
    opciones: [
      { name: "solicitudes", titulo: "Solicitudes", icono: "description", roles: ["coordinador"] },
      { name: "cotizaciones", titulo: "Cotizaciones", icono: "request_quote", roles: ["coordinador"] },
      { name: "cupones", titulo: "Cupones", icono: "confirmation_number", roles: ["coordinador"] },
      { name: "pagos", titulo: "Pagos", icono: "payments", roles: ["coordinador"] },
      { name: "clientes", titulo: "Clientes", icono: "groups", roles: ["coordinador"] },
    ],
  },
  {
    titulo: "Laboratorio",
    opciones: [
      { name: "muestras", titulo: "Muestras", icono: "science", roles: ["coordinador", "analista"] },
  { name: "ordenes", titulo: "Ordenes", icono: "biotech", roles: ["coordinador", "analista"] },
      { name: "informes", titulo: "Informes", icono: "summarize", roles: ["coordinador"] },
    ],
  },
  {
    titulo: "Seguimiento",
    opciones: [
      { name: "encuestas", titulo: "Encuestas", icono: "poll", roles: ["coordinador"] },
      { name: "reclamaciones", titulo: "Reclamaciones", icono: "report_problem", roles: ["coordinador"] },
      { name: "reportes", titulo: "Reportes", icono: "bar_chart", roles: ["coordinador"] },
    ],
  },
  {
    titulo: "Administración",
    opciones: [
      { name: "catalogos", titulo: "Catálogos", icono: "tune", roles: ["coordinador"] },
      { name: "coordinadores", titulo: "Crear coordinador", icono: "admin_panel_settings", roles: ["coordinador"] },
   { name: "auditoria", titulo: "Auditoria", icono: "history", roles: ["coordinador"] },
    ],
  },
  {
    titulo: "Cuenta",
    opciones: [
      { name: "perfil", titulo: "Perfil", icono: "account_circle", roles: TODOS },
    ],
  },
];

const secciones = computed(() =>
  seccionesMenu
    .map((seccion) => ({
      ...seccion,
      opciones: seccion.opciones.filter((opcion) => opcion.roles.includes(auth.rol)),
    }))
    .filter((seccion) => seccion.opciones.length > 0)
);

const tituloSeccion = computed(() => route.meta?.titulo || "Panel");

/**
 * Revalida el token guardado en localStorage al entrar al panel y refresca el
 * usuario/cliente. Si el token ya no es valido, el interceptor de axios cierra
 * la sesion y redirige al login.
 */
onMounted(async () => {
  if (!auth.estaAutenticado) return;

  try {
    const respuesta = await obtenerPerfil();
    auth.actualizarPerfil(respuesta.datos);
    await cargarNotificaciones();
    conectarNotificaciones();
    if (auth.esCliente) await cargarNovedadesCliente();
  } catch (error) {
    // 401/403 los maneja el interceptor de axios.
    if (error?.status !== 401 && error?.status !== 403) {
      notificarAdvertencia("No se pudo validar la sesion con el servidor");
    }
  }
});

onBeforeUnmount(() => socket?.disconnect());

async function cargarNotificaciones() {
  const [lista, datosResumen] = await Promise.all([
    notificacionesService.listarMias({ limit: 8 }),
    notificacionesService.resumen(),
  ]);
  notificaciones.value = lista.datos?.items || [];
  noLeidas.value = datosResumen.datos?.no_leidas || 0;
}

function conectarNotificaciones() {
  socket?.disconnect();
  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";
  socket = io(new URL(apiUrl, window.location.origin).origin, {
    path: "/socket.io",
    auth: { token: auth.token },
  });
  socket.on("notificacion:nueva", (notificacion) => {
    notificaciones.value = [notificacion, ...notificaciones.value].slice(0, 8);
    noLeidas.value += 1;
  });
}

async function abrirNotificacion(notificacion) {
  if (!notificacion.leida_en) {
    await notificacionesService.marcarLeida(notificacion._id);
    notificacion.leida_en = new Date().toISOString();
    noLeidas.value = Math.max(0, noLeidas.value - 1);
  }
  router.push(notificacion.ruta);
}

async function leerTodas() {
  await notificacionesService.marcarTodasLeidas();
  notificaciones.value.forEach((item) => { item.leida_en = new Date().toISOString(); });
  noLeidas.value = 0;
}

async function cargarNovedadesCliente() {
  const resultados = await Promise.allSettled([
    cotizaciones.listarMias({ limit: 100 }),
    pagos.listarMios({ limit: 100 }),
    informes.listarMios({ limit: 100 }),
    reclamaciones.listarMias({ limit: 100 }),
  ]);
  const [cotizacionesRes, pagosRes, informesRes, reclamacionesRes] = resultados.map((resultado) =>
    resultado.status === "fulfilled" ? resultado.value.datos?.items || [] : []
  );

  novedades.value = {
    "mis-cotizaciones": cotizacionesRes.some((item) => item.estado === "PENDIENTE"),
    "mis-pagos": pagosRes.some((item) => item.estado === "RECHAZADO"),
    "mis-informes": informesRes.some((item) => item.fecha_envio && !item.fecha_descarga),
    "mis-reclamaciones": reclamacionesRes.some((item) => item.estado === "RESUELTA"),
  };
}

function salir() {
  auth.cerrarSesion();
  notificarInfo("Sesion cerrada");
  router.push({ name: "login" });
}

/** Abre la confirmación como modal nativo: el navegador gestiona foco, Esc y backdrop. */
function pedirSalida() {
  if (!dialogoSalir.value || dialogoSalir.value.open) return;
  dialogoSalir.value.showModal();
}

/** Solo cierra la sesión si el usuario eligió expresamente "Salir". */
function alCerrarDialogo() {
  const dialogo = dialogoSalir.value;
  if (!dialogo) return;

  const respuesta = dialogo.returnValue;
  // Evita que un valor de una apertura anterior se filtre en esta.
  dialogo.returnValue = "";

  if (respuesta === "salir") salir();
}
</script>

<template>
  <q-layout view="lHh Lpr lFf">
    <q-header elevated class="bg-primary text-white">
      <q-toolbar>
        <q-btn
          flat
          dense
          round
          icon="menu"
          aria-label="Abrir menu"
          @click="general.alternarMenu()"
        />

        <div class="barra-marca lt-md q-mr-sm">
          <MarcaLogo variante="icono" :alto="24" />
        </div>

        <q-toolbar-title class="text-weight-bold text-subtitle1">
          {{ tituloSeccion }}
        </q-toolbar-title>

        <div class="text-caption q-mr-md gt-sm">
          {{ auth.nombreUsuario }}
        </div>

        <q-btn flat dense round icon="notifications" aria-label="Ver notificaciones">
          <q-badge v-if="noLeidas" floating rounded color="negative">
            {{ noLeidas > 99 ? "99+" : noLeidas }}
          </q-badge>
          <q-menu anchor="bottom right" self="top right" :offset="[0, 8]">
            <q-card class="panel-notificaciones">
              <div class="row items-center justify-between q-pa-md">
                <strong>Notificaciones</strong>
                <q-btn
                  v-if="noLeidas"
                  flat dense no-caps color="primary"
                  label="Marcar leídas"
                  @click="leerTodas"
                />
              </div>
              <q-separator />
              <q-list v-if="notificaciones.length" separator>
                <q-item
                  v-for="notificacion in notificaciones"
                  :key="notificacion._id"
                  clickable
                  :class="{ 'notificacion-no-leida': !notificacion.leida_en }"
                  @click="abrirNotificacion(notificacion)"
                >
                  <q-item-section>
                    <q-item-label>{{ notificacion.titulo }}</q-item-label>
                    <q-item-label caption>{{ notificacion.mensaje }}</q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
              <p v-else class="q-pa-md q-ma-none texto-suave">No tienes notificaciones.</p>
            </q-card>
          </q-menu>
        </q-btn>

        <q-btn flat dense round icon="logout" aria-label="Cerrar sesion" @click="pedirSalida">
          <q-tooltip>Cerrar sesion</q-tooltip>
        </q-btn>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="general.menuAbierto"
      show-if-above
      bordered
      :width="264"
      class="bg-white"
      aria-label="Navegación principal"
    >
      <div class="drawer-contenido">
        <div class="drawer-marca q-pa-md row items-center no-wrap">
          <MarcaLogo variante="icono" :alto="40" class="q-mr-sm" />
          <div>
            <div class="text-weight-bold leading-tight">{{ general.titulo }}</div>
          <div class="text-caption texto-suave">Gestion de laboratorio</div>
          </div>
        </div>

        <q-separator />

        <nav class="drawer-menu" aria-label="Menú principal">
          <q-list padding>
            <template v-for="seccion in secciones" :key="seccion.titulo">
              <q-item-label header class="menu-seccion">
                {{ seccion.titulo }}
              </q-item-label>

              <q-item
                v-for="opcion in seccion.opciones"
                :key="opcion.name"
                v-ripple
                clickable
                class="enlace-menu"
                role="listitem"
          :to="{ name: opcion.name }"
              >
                <q-item-section avatar>
                  <q-icon :name="opcion.icono" />
                </q-item-section>
                <q-item-section>{{ opcion.titulo }}</q-item-section>
                <q-item-section v-if="novedades[opcion.name]" side>
                  <q-badge
                    rounded
                    color="negative"
                    aria-label="Tienes una novedad pendiente en este módulo"
                  />
                </q-item-section>
              </q-item>
            </template>
          </q-list>
        </nav>
      </div>
    </q-drawer>

    <q-page-container>
      <RouterView v-slot="{ Component, route: ruta }">
        <Transition name="vista" mode="out-in" @after-enter="enfocarTituloVista">
          <component :is="Component" :key="ruta.path" />
        </Transition>
      </RouterView>
    </q-page-container>
  </q-layout>

  <dialog
    ref="dialogoSalir"
    class="confirmar-salida"
    aria-labelledby="titulo-confirmar-salida"
    @close="alCerrarDialogo"
  >
    <h1 id="titulo-confirmar-salida" class="confirmar-salida__titulo">
      ¿Cerrar sesión?
    </h1>
    <p class="confirmar-salida__mensaje">
      ¿Seguro que quieres salir de LABFICAT? Tendrás que iniciar sesión de nuevo para continuar.
    </p>
    <form method="dialog" class="confirmar-salida__acciones">
      <button class="btn-outline" type="submit" value="cancelar" autofocus>
        Cancelar
      </button>
      <button class="btn-primary" type="submit" value="salir">Salir</button>
    </form>
  </dialog>
</template>

<style scoped>
.leading-tight {
  line-height: 1.2;
}

.drawer-contenido {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.drawer-marca {
  flex: 0 0 auto;
}

.drawer-menu {
  flex: 1 1 auto;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.menu-seccion {
  padding: 12px 24px 4px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-slate);
}

.menu-seccion:first-child {
  padding-top: 4px;
}

.enlace-menu {
  min-height: 44px;
  border-radius: 10px;
  margin: 2px 8px;
  color: var(--color-text);
}

.enlace-menu .q-icon {
  font-size: 20px;
}

.enlace-menu .q-item__section--avatar {
  min-width: 0;
  padding-right: 12px;
}

.enlace-menu:hover {
  background: var(--color-pebble);
}

.enlace-menu.router-link-active,
.enlace-menu.q-router-link--active {
  background: var(--color-accent-strong);
  color: #fff;
  font-weight: 600;
}

.enlace-menu.router-link-active .q-icon,
.enlace-menu.q-router-link--active .q-icon {
  color: #fff;
}

.panel-notificaciones {
  width: min(24rem, calc(100vw - 2 * var(--spacing-16)));
  max-height: min(32rem, 75vh);
  overflow-y: auto;
}

.notificacion-no-leida {
  background: color-mix(in srgb, var(--color-accent) 8%, var(--surface-panel));
}

/* Modal nativo: el navegador aporta inert, foco, top layer y cierre con Esc. */
.confirmar-salida {
  max-inline-size: min(28rem, calc(100vw - 2 * var(--spacing-16)));
  border: 1px solid var(--color-mist);
  border-radius: var(--radius-xl);
  padding: var(--spacing-24);
  background: var(--surface-panel);
  color: var(--color-text);
  box-shadow: 0 18px 48px color-mix(in oklab, var(--color-text-strong) 22%, transparent);
}

.confirmar-salida:modal {
  overscroll-behavior: contain;
}

.confirmar-salida::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background: color-mix(in oklab, var(--color-text-strong) 55%, transparent);
}

.confirmar-salida__titulo {
  margin: 0;
  font: var(--font-weight-bold) var(--text-subheading) / var(--leading-subheading)
    var(--font-plus-jakarta-sans);
}

.confirmar-salida__mensaje {
  margin: var(--spacing-16) 0 var(--spacing-24);
  color: var(--color-slate);
  font-size: var(--text-body-sm);
  line-height: var(--leading-body-sm);
}

.confirmar-salida__acciones {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--spacing-8);
}
</style>
