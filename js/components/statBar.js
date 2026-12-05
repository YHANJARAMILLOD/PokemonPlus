/**
 * components/statBar.js — Dueño: Yhank
 * Barra horizontal para una estadística (ficha) o para los PS en la batalla.
 * Toma el color del tipo del contenedor (variable --c).
 */
import { el } from '../utils/dom.js';

/** Clave de stats de pokeapi.js → texto en pantalla. */
export const NOMBRES_STATS = {
  hp: 'PS',
  ataque: 'Ataque',
  defensa: 'Defensa',
  ataqueEspecial: 'At. especial',
  defensaEspecial: 'Def. especial',
  velocidad: 'Velocidad',
};

/**
 * @param {string} etiqueta  "PS", "Ataque"...
 * @param {number} valor
 * @param {number} maximo    255 en la ficha (máximo posible); hp máximo en la batalla
 * @returns {HTMLElement}
 */
export function crearBarra(etiqueta, valor, maximo = 255) {
  const fila = el('div', 'stat');
  const pista = el('div', 'stat-pista');
  const relleno = el('div', 'stat-relleno');
  relleno.style.width = `${Math.min(100, (valor / maximo) * 100)}%`;
  pista.append(relleno);
  pista.setAttribute('role', 'meter');
  pista.setAttribute('aria-label', etiqueta);
  pista.setAttribute('aria-valuemin', '0');
  pista.setAttribute('aria-valuemax', String(maximo));
  pista.setAttribute('aria-valuenow', String(valor));

  fila.append(el('span', 'stat-nombre', etiqueta), el('span', 'stat-valor', String(valor)), pista);
  return fila;
}
