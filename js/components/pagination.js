/**
 * components/pagination.js — Dueño: Yhank (Samu lo reutiliza en equipo.html)
 * Paginación reutilizable: « 1 2 3 … » con página activa resaltada. Vale 12.5 % de la nota.
 */

/**
 * TODO (Yhank)
 * @param {HTMLElement} contenedor  <nav id="paginacion">
 * @param {{ paginaActual:number, totalPaginas:number, alCambiar:(pagina:number) => void }} opciones
 */
export function renderPaginacion(contenedor, { paginaActual, totalPaginas, alCambiar }) {
  contenedor.replaceChildren();
}
