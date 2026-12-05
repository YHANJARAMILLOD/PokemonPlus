/**
 * components/typeFilter.js — Dueño: Yhank
 * Botones para seccionar el catálogo por tipo (los 15 tipos de la Gen I) + "Todos".
 */

/** Tipos que existen en la 1.ª generación (nombre en la API → texto en pantalla). */
export const TIPOS_GEN1 = {
  normal: 'Normal', fire: 'Fuego', water: 'Agua', grass: 'Planta', electric: 'Eléctrico',
  ice: 'Hielo', fighting: 'Lucha', poison: 'Veneno', ground: 'Tierra', flying: 'Volador',
  psychic: 'Psíquico', bug: 'Bicho', rock: 'Roca', ghost: 'Fantasma', dragon: 'Dragón',
};

/**
 * TODO (Yhank)
 * @param {HTMLElement} contenedor  <section id="filtros">
 * @param {(tipo: string|null) => void} alElegir  null = todos
 */
export function renderFiltroTipos(contenedor, alElegir) {
  contenedor.replaceChildren();
}
