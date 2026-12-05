/**
 * game/ia.js — Dueño: Yhank
 * Entrenador virtual con 3 dificultades. Su equipo: 6 ids aleatorios entre 1 y 151.
 */

export const DIFICULTADES = {
  facil: { nivel: 45, etiqueta: 'Fácil' },     // ataque al azar
  normal: { nivel: 50, etiqueta: 'Normal' },   // mejor ataque el 70 % de las veces
  dificil: { nivel: 55, etiqueta: 'Difícil' }, // siempre el más efectivo y cambia si está en desventaja
};

/** TODO (Yhank): 6 ids distintos al azar entre 1 y 151. */
export function equipoAleatorio() {
  return [];
}

/**
 * TODO (Yhank)
 * @param {object} estado  estado del motor (la IA es el equipo 1)
 * @param {'facil'|'normal'|'dificil'} dificultad
 * @returns {{tipo:'atacar'|'cambiar', indice:number}}
 */
export function elegirAccion(estado, dificultad) {
  return { tipo: 'atacar', indice: 0 };
}
