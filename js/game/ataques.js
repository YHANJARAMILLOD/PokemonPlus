/**
 * game/ataques.js — Dueño: Yhank
 * Cada Pokémon lleva 2 ataques sacados de esta tabla local (no se piden a la API para ir rápido):
 * uno normal + uno de su primer tipo.
 */

// TODO (Yhank): un ataque por cada tipo de TIPOS_GEN1.
export const ATAQUES_POR_TIPO = {
  normal: { nombre: 'Placaje', tipo: 'normal', poder: 40 },
  fire: { nombre: 'Lanzallamas', tipo: 'fire', poder: 90 },
  water: { nombre: 'Hidrobomba', tipo: 'water', poder: 90 },
  // ...
};

/**
 * TODO (Yhank)
 * @param {string[]} tipos
 * @returns {{nombre:string, tipo:string, poder:number}[]}  2 ataques
 */
export function ataquesPara(tipos) {
  return [ATAQUES_POR_TIPO.normal];
}
