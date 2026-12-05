/**
 * components/statBar.js — Dueño: Yhank
 * Barra horizontal para una estadística (ficha) o para los PS en la batalla.
 */

/**
 * TODO (Yhank)
 * @param {string} etiqueta  "PS", "Ataque"...
 * @param {number} valor
 * @param {number} maximo    255 en la ficha; hp máximo en la batalla
 * @returns {HTMLElement}
 */
export function crearBarra(etiqueta, valor, maximo = 255) {
  const barra = document.createElement('div');
  barra.className = 'stat';
  return barra;
}
