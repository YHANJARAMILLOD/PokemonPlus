/**
 * game/tipos.js — Dueño: Yhank
 * Tabla de efectividad de tipos de la Gen I (atacante → defensor → multiplicador).
 * Lo que no esté en la tabla vale 1.
 */

// TODO (Yhank): completar los 15 tipos. Ejemplos del formato:
export const TABLA_TIPOS = {
  fire: { grass: 2, ice: 2, bug: 2, fire: 0.5, water: 0.5, rock: 0.5, dragon: 0.5 },
  water: { fire: 2, ground: 2, rock: 2, water: 0.5, grass: 0.5, dragon: 0.5 },
  // grass: {...}, electric: {...}, ...
};

/**
 * Multiplicador contra un defensor de uno o dos tipos (se multiplican).
 * @param {string} tipoAtaque
 * @param {string[]} tiposDefensor
 * @returns {number} 0, 0.25, 0.5, 1, 2 o 4
 */
export function efectividad(tipoAtaque, tiposDefensor) {
  return tiposDefensor.reduce((mult, tipo) => mult * (TABLA_TIPOS[tipoAtaque]?.[tipo] ?? 1), 1);
}
