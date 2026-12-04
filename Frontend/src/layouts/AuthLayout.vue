<script setup>
import MarcaLogo from "@/components/Common/MarcaLogo.vue";
import { useGeneralStore } from "@/store/General";

defineProps({
  titulo: { type: String, default: "" },
  subtitulo: { type: String, default: "" },
  /** Texto corto sobre el titulo, por ejemplo "Paso 2 de 2". */
  paso: { type: String, default: "" },
  ancho: { type: String, default: "440px" },
  /** Oculta el panel de marca y centra el formulario en toda la pantalla. */
  sinMarca: { type: Boolean, default: false },
});

const general = useGeneralStore();
</script>

<template>
  <div class="auth-page" :class="{ 'auth-page--simple': sinMarca }">
    <aside v-if="!sinMarca" class="auth-marca">
      <div class="auth-marca__decoracion" aria-hidden="true">
        <span class="auth-marca__forma auth-marca__forma--amarilla"></span>
        <span class="auth-marca__forma auth-marca__forma--azul"></span>
        <span class="auth-marca__forma auth-marca__forma--contorno"></span>
      </div>

      <div class="auth-marca__contenido">
        <div class="auth-marca__marca">
          <MarcaLogo variante="completo" :alto="52" />
        </div>

        <p class="eyebrow auth-marca__eyebrow">Gestion de laboratorio</p>
        <h1 class="auth-marca__titulo">{{ general.titulo }}</h1>
        <p class="auth-marca__texto">
          Solicita analisis, sigue tus muestras y descarga tus informes desde un
          solo lugar.
        </p>

        <ul class="auth-marca__puntos">
          <li>
            <q-icon name="check_circle" size="18px" aria-hidden="true" />
            <span>Solicitudes y cotizaciones en linea</span>
          </li>
          <li>
            <q-icon name="check_circle" size="18px" aria-hidden="true" />
            <span>Seguimiento por etapas</span>
          </li>
          <li>
            <q-icon name="check_circle" size="18px" aria-hidden="true" />
            <span>Informes y encuestas de satisfaccion</span>
          </li>
        </ul>
      </div>
    </aside>

    <div v-if="sinMarca" class="auth-fondo" aria-hidden="true">
      <span class="auth-fondo__circulo auth-fondo__circulo--1"></span>
      <span class="auth-fondo__circulo auth-fondo__circulo--2"></span>
      <span class="auth-fondo__circulo auth-fondo__circulo--3"></span>
    </div>

    <main class="auth-formulario" :class="{ 'auth-formulario--simple': sinMarca }">
      <section class="auth-tarjeta" :style="{ '--auth-ancho': ancho }">
        <header class="auth-cabecera">
          <p v-if="paso" class="auth-paso">{{ paso }}</p>
          <h2 v-if="titulo" class="auth-cabecera__titulo">{{ titulo }}</h2>
          <p v-if="subtitulo" class="auth-cabecera__subtitulo">{{ subtitulo }}</p>
        </header>

        <slot />

        <slot name="pie" />
      </section>
    </main>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(420px, 0.95fr);
  background: var(--surface-canvas);
}

/* ── Panel de marca ─────────────────────────────────────────── */
.auth-marca {
  position: relative;
  display: flex;
  align-items: center;
  overflow: hidden;
  overflow: clip;
  padding: clamp(40px, 6vw, 96px);
  color: var(--color-paper);
  background: linear-gradient(
    155deg,
    var(--color-accent-strong) 0%,
    var(--sena-azul-oscuro) 100%
  );
}

.auth-marca__decoracion {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.auth-marca__forma {
  position: absolute;
  border-radius: var(--radius-full);
}

.auth-marca__forma--amarilla {
  width: 420px;
  height: 420px;
  top: -140px;
  right: -120px;
  background: color-mix(in srgb, var(--sena-amarillo) 20%, transparent);
}

.auth-marca__forma--azul {
  width: 320px;
  height: 320px;
  bottom: -110px;
  left: -80px;
  background: color-mix(in srgb, var(--sena-azul-claro) 18%, transparent);
}

.auth-marca__forma--contorno {
  width: 280px;
  height: 280px;
  right: -60px;
  bottom: 22%;
  border: 2px solid color-mix(in srgb, var(--color-paper) 22%, transparent);
}

.auth-marca__contenido {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 520px;
}

.auth-marca__marca {
  display: inline-flex;
  align-items: center;
  padding: 14px 18px;
  margin-bottom: clamp(24px, 4vw, 48px);
  background: var(--surface-panel);
  border-radius: var(--radius-xl);
}

.auth-marca__eyebrow {
  color: color-mix(in srgb, var(--color-paper) 80%, transparent);
  margin: 0 0 8px;
}

.auth-marca__titulo {
  font-size: clamp(40px, 5vw, 64px);
  line-height: 1.02;
  letter-spacing: -1.6px;
  font-weight: var(--font-weight-bold);
  margin: 0 0 16px;
}

.auth-marca__texto {
  max-width: 460px;
  margin: 0;
  color: color-mix(in srgb, var(--color-paper) 82%, transparent);
  font-size: var(--text-body);
  line-height: var(--leading-body);
}

.auth-marca__puntos {
  display: grid;
  gap: 12px;
  margin: 32px 0 0;
  padding: 0;
  list-style: none;
  color: color-mix(in srgb, var(--color-paper) 90%, transparent);
}

.auth-marca__puntos li {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* ── Columna del formulario ─────────────────────────────────── */
.auth-formulario {
  display: grid;
  place-items: center;
  padding: clamp(24px, 4vw, 48px);
}

.auth-tarjeta {
  width: min(var(--auth-ancho, 440px), 100%);
  padding: clamp(24px, 4vw, 40px);
  background: var(--surface-panel);
  border: 1px solid var(--color-mist);
  border-radius: var(--radius-xl);
}

/* ── Modo sin panel de marca (recuperar / restablecer) ─────── */
.auth-page--simple {
  position: relative;
  overflow: hidden;
  grid-template-columns: 1fr;
  background: var(--surface-canvas);
}

.auth-fondo {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.auth-fondo__circulo {
  position: absolute;
  aspect-ratio: 1;
  border-radius: var(--radius-full);
}

.auth-fondo__circulo--1 {
  width: clamp(280px, 44vw, 520px);
  top: -18%;
  right: -10%;
  background: color-mix(in srgb, var(--color-accent) 7%, transparent);
}

.auth-fondo__circulo--2 {
  width: clamp(220px, 34vw, 400px);
  bottom: -16%;
  left: -8%;
  background: color-mix(in srgb, var(--sena-verde-oscuro) 5%, transparent);
}

.auth-fondo__circulo--3 {
  width: clamp(180px, 26vw, 320px);
  right: 12%;
  bottom: 14%;
  border: 1px solid color-mix(in srgb, var(--color-accent) 16%, transparent);
}

.auth-formulario--simple {
  position: relative;
  z-index: 1;
  align-items: safe center;
  justify-items: center;
  padding: clamp(24px, 6vw, 64px);
}

.auth-page--simple .auth-tarjeta {
  max-width: 460px;
  margin-inline: auto;
  box-shadow: 0 24px 70px -52px rgb(0 26 43 / 50%);
}

.auth-cabecera {
  margin-bottom: 24px;
}

.auth-paso {
  margin: 0 0 4px;
  font-size: var(--text-caption);
  font-weight: var(--font-weight-bold);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-accent-strong);
}

.auth-cabecera__titulo {
  margin: 0;
  font-size: clamp(24px, 3vw, 30px);
  line-height: 1.15;
  letter-spacing: -0.4px;
  font-weight: var(--font-weight-bold);
  color: var(--color-text-strong);
}

.auth-cabecera__subtitulo {
  margin: 6px 0 0;
  font-size: var(--text-body-sm);
  line-height: 1.5;
  color: var(--color-slate);
}

/* Evita el zoom automatico de iOS: los campos nunca bajan de 16px. */
.auth-tarjeta :deep(.q-field__native),
.auth-tarjeta :deep(.q-field__input) {
  font-size: max(1rem, 1em);
}

/* ── Tablet ─────────────────────────────────────────────────── */
@media (width < 1024px) {
  .auth-page {
    grid-template-columns: 1fr;
  }

  .auth-marca {
    min-height: 184px;
    justify-content: center;
    padding: 24px 24px 40px;
    text-align: center;
  }

  .auth-marca__contenido {
    display: grid;
    justify-items: center;
    gap: 6px;
    max-width: 560px;
  }

  .auth-marca__marca {
    margin-bottom: 16px;
    padding: 10px 14px;
  }

  .auth-marca__eyebrow {
    margin-bottom: 2px;
  }

  .auth-marca__titulo {
    font-size: 34px;
    margin-bottom: 0;
  }

  .auth-marca__texto,
  .auth-marca__puntos {
    display: none;
  }

  .auth-formulario {
    align-items: start;
    padding: 0 20px 32px;
  }

  .auth-tarjeta {
    margin-top: -28px;
    box-shadow: 0 18px 40px -28px rgb(0 26 43 / 45%);
  }

  .auth-formulario--simple {
    align-items: safe center;
    padding: clamp(24px, 6vw, 48px);
  }

  .auth-page--simple .auth-tarjeta {
    margin-top: 0;
    box-shadow: 0 18px 40px -36px rgb(0 26 43 / 35%);
  }
}

/* ── Movil ──────────────────────────────────────────────────── */
@media (width < 640px) {
  .auth-marca {
    min-height: 96px;
    padding: 16px;
  }

  .auth-marca__marca {
    margin: 0;
    padding: 8px 12px;
  }

  .auth-marca__eyebrow,
  .auth-marca__titulo {
    display: none;
  }

  .auth-formulario {
    place-items: stretch;
    padding: 24px 20px max(32px, env(safe-area-inset-bottom));
  }

  .auth-tarjeta {
    width: 100%;
    margin-top: 0;
    padding: 0;
    background: transparent;
    border: 0;
    box-shadow: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-page *,
  .auth-page *::before,
  .auth-page *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
