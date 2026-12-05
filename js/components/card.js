/**
 * components/card.js — Dueño: Yhank (Samu lo reutiliza en equipo.html)
 * Tarjeta reutilizable creada con el DOM (createElement), nunca escrita en el HTML.
 * Debe mostrar como mínimo: imagen, título (nombre) y año (1996) — requisito de la tarea.
 */

/**
 * TODO (Yhank)
 * @param {{id:number, nombre:string, tipos?:string[], anio?:number}} pokemon
 * @param {{ alHacerClic?: (pokemon) => void }} opciones  en el catálogo abre pages/pokemon.html?id=,
 *        en equipo.html lo agrega al equipo.
 * @returns {HTMLElement} <article class="card">
 */
export function crearTarjeta(pokemon, opciones = {}) {
  const tarjeta = document.createElement('article');
  tarjeta.className = 'card';
  tarjeta.textContent = `#${pokemon.id} ${pokemon.nombre}`; // reemplazar por la tarjeta real
  return tarjeta;
}
