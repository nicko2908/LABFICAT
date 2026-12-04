/**
 * Enfoca el titulo de la vista recien montada.
 *
 * Se ejecuta después de la transición para que el foco no quede en un enlace
 * o boton que ya no existe, y para que lectores de pantalla anuncien el nuevo
 * contexto. `preventScroll` evita saltos bruscos junto con el scroll del router.
 */
export function enfocarTituloVista() {
  const titulo =
    document.querySelector(".q-page-container h1") ||
    document.querySelector(".q-page-container h2") ||
    document.querySelector(".auth-page h2") ||
    document.querySelector("main h1") ||
    document.querySelector("main h2");

  if (!titulo) return;

  titulo.setAttribute("tabindex", "-1");
  titulo.focus({ preventScroll: true });
}
