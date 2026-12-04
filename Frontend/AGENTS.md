# AGENTS.md — Frontend LABFICAT

Guía operativa para agentes y desarrolladores que trabajen en `Frontend/`.
Complementa `README.md` (estructura, contrato de validación, roles) y `desing.md`
(tokens de marca). No los dupliques: si algo cambia, actualiza la fuente original.

## 1. Stack y límites

- Vue 3 (`<script setup>`) + Quasar 2 + Vue Router + Pinia + Vite.
- Alias `@/` → `src/` (ver `jsconfig.json`).
- Ninguna vista llama a `axios`: siempre `src/services/`.
- No agregar dependencias nuevas sin justificar qué problema resuelve frente a
  una primitiva de plataforma o algo que Quasar ya provee.

## 2. Skill obligatoria: `modern-web-guidance`

Ubicación: `.agents/skills/modern-web-guidance/` (versión fijada en
`skills-lock.json`; **no editar** esos archivos a mano).
Es un buscador de buenas prácticas web modernas (HTML/CSS/JS vanilla).

**Cuándo usarla (obligatorio):** antes de implementar o modificar cualquier
cosmético o interacción de UI: tablas, diálogos/modales, formularios,
validación, selects, scrollbars, dark mode, animaciones, canvas, scroll,
accesibilidad, performance percibida (LCP/INP/CLS), sanitización, fechas.

**Cuándo NO usarla:** backend, SQL, CI/CD, Docker, configuración de Vite,
ESLint, tests, renombres o documentación.

**Flujo:**

1. Buscar con una consulta de 2–5 palabras en inglés, un solo concepto:

   ```powershell
   npx.cmd -y modern-web-guidance@latest search "responsive data table"
   npx.cmd -y modern-web-guidance@latest search "confirmation modal dialog"
   ```

   Sin nombres de framework (`Quasar`, `Vue`) ni nombres de archivos/dominio.
   Si el resultado es débil, reformular una vez con el sustantivo concreto
   (`dialog`, `table`, `form`, `popover`).

2. Recuperar la guía (varias separadas por coma) y leerla completa:

   ```powershell
   npx.cmd -y modern-web-guidance@latest retrieve "ui-components/dialog,accessibility"
   ```

3. Adaptar a Vue + Quasar **sin eliminar la feature moderna**. Las guías no
   son de framework: usa refs para `showModal()`/`moveBefore()`, `useId()`
   para IDs únicos, y atributos nuevos con spread/cast cuando hagan falta.

4. Verificar el cambio contra la guía antes de cerrar la tarea.

5. En la entrega, incluir una sección `### Modern Web Guidance` con una línea
   por guía aplicada: qué API/override/fallback se usó y qué problema evita.

Si no hay red: reintentar con `npx --offline …`. Si aun así falla, continuar
sin inventar guías y dejar constancia en la entrega.

## 3. Política de soporte de navegadores

Base: **Baseline Widely available** → se puede usar sin fallback.

Para features **Baseline Newly available** (o posteriores):

- Se permiten si están **detectadas en runtime** (`if ('showModal' in ...)`) o
  degradan con gracia.
- El fallback debe ser **≤ 20 líneas y sin dependencias externas**.
- Si el fallback supera ese límite, no adoptar la feature: resolver con CSS/JS
  compatible con la base.

Excepciones explícitas:

- Si el destino es un runtime fijo (Electron/Tauri) o un navegador concreto,
  documentarlo aquí antes de relajar la política.
- No copiar archivos desde `node_modules` como polyfill. Usar
  `import('paquete')` dinámico en efectos de cliente si hace falta.

## 4. Sistema de diseño

Fuente de verdad: `src/styles/main.scss` (tokens CSS) y `desing.md`.
`src/styles/variables.scss` contiene variables SCSS de Quasar.

- No escribir colores, radios, espaciados ni tipografías en duro: usar
  `var(--color-*)`, `var(--radius-*)`, `var(--spacing-*)`, `var(--text-*)`.
- Todo `var(--x)` usado en `main.scss` debe existir en `:root`. Los tokens SCSS
  (`$radius-*`) **no** son variables CSS: no se pueden usar con `var()`.
- Preferir `color-mix()`/`oklch()` sobre mezclas manuales ya resueltas.
- Nuevos componentes: prefijo por responsabilidad (`Common`, `Domain`, `Forms`,
  `Tables`) y estilos `scoped` salvo que el estilo sea realmente global.
- Los títulos de página y de sección (`EncabezadoPagina` y
  `.section-box__title`) no llevan iconos a la izquierda. Los iconos se reservan
  para acciones, estados, tarjetas y elementos de navegación.
- **Dashboards:** reutilizar `components/Dashboard` (`DonutEstados`,
  `BarraMetrica`, `AccesosRapidos`, `LineaPasos`, `SeguimientoSolicitud`). Las
  gráficas hechas con CSS deben incluir leyenda visible o `aria-label` con los
  datos; no introducir librerías de charts para métricas simples. Las líneas de
  pasos muestran como máximo 7 pasos y hacen ventana alrededor del paso actual.
- Mantener el foco visible y el contraste AA; el verde de acento sobre blanco
  usa `--color-accent-strong`, no `--color-accent`.

## 5. Reglas de UI/UX

- **Formularios:** `label` siempre; `autocomplete` correcto (`email`,
  `current-password`, `new-password`, `one-time-code`, `name`, `tel`,
  `street-address`); `type`/`inputmode` adecuados; validar después de la
  interacción, no en cada tecla al cargar.
  - En los formularios de autenticación, `<q-form novalidate>` + `required` +
    reglas de Quasar: el atributo nativo aporta semántica y Quasar controla el
    mensaje y el foco del primer campo inválido.
  - Reutilizar `components/Forms/CampoContrasena.vue` para cualquier contraseña:
    ya incluye `aria-pressed`, el toggle mostrar/ocultar y `autocomplete`
    correcto.
- **Errores:** anunciarlos a lectores de pantalla (texto asociado al campo o
  `role="alert"`), no solo con color.
- **Diálogos:** foco inicial dentro del diálogo, foco atrapado, cierre con
  `Escape`, devolver el foco al disparador y bloquear el scroll de fondo.
- **Tablas:** en móvil no fuerces scroll horizontal sin affordance; encabezado
  sticky ya está en `.my-sticky-header-table`, pero revisa altura fija `60vh`.
- **Imágenes:** `width`/`height` intrínsecos para evitar CLS; `loading="lazy"`
  salvo la imagen LCP; `fetchpriority="high"` solo en la LCP.
- **Listas largas:** `content-visibility: auto` + `contain-intrinsic-size` en
  lugar de renderizar todo.
- **Texto:** respetar el escalado del sistema (`rem`, no `px` para texto de
  lectura); probar a 200 % de zoom sin pérdida de contenido.
- **Scrollbars:** además de `::-webkit-scrollbar`, definir `scrollbar-color` y
  `scrollbar-width` para Firefox.
- **Canvas (firma, adjuntos):** escalar por `devicePixelRatio`, manejar
  `pointercancel`, no serializar en cada `pointermove`.
- **Transiciones de vista:** `App.vue` y `MainLayout.vue` usan
  `<Transition name="vista" mode="out-in">`. Los estilos viven en `main.scss` y
  solo se aplican con `prefers-reduced-motion: no-preference`. Al terminar la
  entrada, `enfocarTituloVista()` mueve el foco al título de la nueva vista.
- **Fechas:** usar `Intl.DateTimeFormat` con `timeZone` explícita y locale del
  usuario; no construir fechas con strings ambiguos.

## 6. Seguridad

- Prohibido `v-html` con datos de la API sin sanitización explícita
  (`security/sanitize-untrusted-html`).
- Descargas y blobs: validar `Content-Type` y no confiar en el nombre de archivo
  del servidor para la ruta final.
- No exponer tokens en logs, URLs ni mensajes de error.

## 7. Checklist antes de cerrar un cambio de UI

- [ ] ¿Consulté `modern-web-guidance` para el patrón involucrado?
- [ ] ¿Usé tokens del design system (sin colores/tamaños en duro)?
- [ ] ¿Teclado: tab, enter/space, escape, foco visible y orden lógico?
- [ ] ¿Lector de pantalla: labels, roles, estados de error y carga?
- [ ] ¿Móvil (≥320 px) y escritorio; sin scroll horizontal accidental?
- [ ] ¿Zoom 200 % y `prefers-reduced-motion`?
- [ ] ¿Contraste AA en texto, bordes de foco y estados deshabilitados?
- [ ] ¿CLS/INP: imágenes dimensionadas, listas largas diferidas?
- [ ] `npm run build` compila sin warnings nuevos.
- [ ] Sección `### Modern Web Guidance` incluida en la entrega.

## 8. Comandos útiles

```powershell
npm run dev       # http://localhost:5173
npm run build     # genera en ../Backend/public
npm run preview
npx.cmd -y modern-web-guidance@latest list   # catálogo completo (usar con criterio)
npx.cmd -y modern-web-guidance@latest legacy-scan src --json  # solo auditoría amplia
```

`legacy-scan` es para barridos de modernización de todo `src/`, no para cambios
puntuales. Sus hallazgos se verifican contra `keepWhen`/`dropWhen` antes de
tocar código.
