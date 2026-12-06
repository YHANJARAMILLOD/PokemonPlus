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

const EFECTOS_PROPIOS_GEN1 = {
  explosion: { seDebilita: true },
  autodestruccion: { seDebilita: true },
  'self-destruct': { seDebilita: true },
  'doble filo': { retroceso: 33 },
  'double-edge': { retroceso: 33 },
  derribo: { retroceso: 25 },
  'take-down': { retroceso: 25 },
  sumision: { retroceso: 25 },
  submission: { retroceso: 25 },
  'patada salto': { retrocesoSiFalla: true },
  'jump-kick': { retrocesoSiFalla: true },
  'patada salto alta': { retrocesoSiFalla: true },
  'high-jump-kick': { retrocesoSiFalla: true },
};

const normalizarNombreAtaque = (texto) =>
  String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

/**
 * Conserva o completa banderas de daño propio (sacrificio, retroceso, daño al fallar)
 * para ataques de PokeAPI y para equipos guardados antes de incorporar estos metadatos.
 */
export function enriquecerEfectoPropio(ataque) {
  const clave = normalizarNombreAtaque(ataque?.slug || ataque?.nombre);
  const respaldo = EFECTOS_PROPIOS_GEN1[clave] ?? {};
  const retroceso = Number(ataque?.retroceso) > 0 ? Math.round(Number(ataque.retroceso)) : (respaldo.retroceso ?? 0);
  const seDebilita = Boolean(ataque?.seDebilita || respaldo.seDebilita);
  const retrocesoSiFalla = Boolean(ataque?.retrocesoSiFalla || respaldo.retrocesoSiFalla);

  return {
    nombre: ataque.nombre,
    tipo: ataque.tipo,
    poder: Number(ataque.poder),
    ...(retroceso > 0 ? { retroceso } : {}),
    ...(seDebilita ? { seDebilita: true } : {}),
    ...(retrocesoSiFalla ? { retrocesoSiFalla: true } : {}),
  };
}
