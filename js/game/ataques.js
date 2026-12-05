/**
 * game/ataques.js — Dueño: Yhank
 * Cada Pokémon lleva 2 ataques de esta tabla local (no se piden a la API para ir rápido):
 * uno por cada tipo; si tiene un solo tipo, el segundo es Placaje.
 */

export const ATAQUES_POR_TIPO = {
  normal: { nombre: 'Golpe Cuerpo', tipo: 'normal', poder: 85 },
  fire: { nombre: 'Lanzallamas', tipo: 'fire', poder: 90 },
  water: { nombre: 'Surf', tipo: 'water', poder: 90 },
  grass: { nombre: 'Bomba Germen', tipo: 'grass', poder: 80 },
  electric: { nombre: 'Rayo', tipo: 'electric', poder: 90 },
  ice: { nombre: 'Rayo Hielo', tipo: 'ice', poder: 90 },
  fighting: { nombre: 'Demolición', tipo: 'fighting', poder: 75 },
  poison: { nombre: 'Bomba Lodo', tipo: 'poison', poder: 90 },
  ground: { nombre: 'Terremoto', tipo: 'ground', poder: 100 },
  flying: { nombre: 'Tajo Aéreo', tipo: 'flying', poder: 75 },
  psychic: { nombre: 'Psíquico', tipo: 'psychic', poder: 90 },
  bug: { nombre: 'Tijera X', tipo: 'bug', poder: 80 },
  rock: { nombre: 'Avalancha', tipo: 'rock', poder: 75 },
  ghost: { nombre: 'Bola Sombra', tipo: 'ghost', poder: 80 },
  dragon: { nombre: 'Pulso Dragón', tipo: 'dragon', poder: 85 },
  fairy: { nombre: 'Fuerza Lunar', tipo: 'fairy', poder: 95 },
  steel: { nombre: 'Cabeza de Hierro', tipo: 'steel', poder: 80 },
};

export const PLACAJE = { nombre: 'Placaje', tipo: 'normal', poder: 50 };

/**
 * @param {string[]} tipos  tipos del Pokémon (principal primero)
 * @returns {{nombre:string, tipo:string, poder:number}[]}  2 ataques
 */
export function ataquesPara(tipos) {
  const propios = tipos.map((tipo) => ATAQUES_POR_TIPO[tipo]).filter(Boolean).slice(0, 2);
  if (propios.length < 2) propios.push(PLACAJE);
  return propios.map((ataque) => ({ ...ataque }));
}
