/**
 * components/teamSlot.js — Dueño: Samu
 * Casilla del equipo (6 en total): vacía o con el mini sprite y un botón para quitarlo.
 */

/**
 * TODO (Samu)
 * @param {{id:number, nombre:string} | null} pokemon
 * @param {() => void} alQuitar
 * @returns {HTMLElement}
 */
export function crearCasilla(pokemon, alQuitar) {
  const casilla = document.createElement('div');
  casilla.className = 'casilla';
  return casilla;
}
