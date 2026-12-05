/**
 * api/pokeapi.js — Dueño: Yhank
 * Todas las peticiones GET a PokeAPI (https://pokeapi.co/api/v2) con fetch + async/await.
 * Solo 1.ª generación: ids 1–151.
 */

export const API = 'https://pokeapi.co/api/v2';
export const TOTAL_GEN1 = 151;
export const POR_PAGINA = 20;

/** "Año de publicación" para la tarjeta: la Gen I salió en 1996 (Pokémon Rojo/Verde). */
export const ANIO_POR_GENERACION = { 'generation-i': 1996 };

/** GET genérico con manejo de errores. */
export async function obtenerJSON(url) {
  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error(`Error ${respuesta.status} al pedir ${url}`);
  return respuesta.json();
}

/**
 * TODO (Yhank): página de la Gen I.
 * GET /pokemon?limit=20&offset=(pagina-1)*20 — recortar para no pasar de 151.
 * @param {number} pagina 1..8
 * @returns {Promise<{ resultados: {id:number, nombre:string}[], totalPaginas: number }>}
 */
export async function obtenerPaginaGen1(pagina = 1) {
  // pista: el id sale de la url: ".../pokemon/25/" → 25
  return { resultados: [], totalPaginas: Math.ceil(TOTAL_GEN1 / POR_PAGINA) };
}

/**
 * TODO (Yhank): todos los Pokémon Gen I de un tipo.
 * GET /type/{tipo} → data.pokemon[].pokemon → quedarse con id ≤ 151. Se pagina en el cliente.
 * @param {string} tipo p. ej. "fire"
 * @returns {Promise<{id:number, nombre:string}[]>}
 */
export async function obtenerPorTipo(tipo) {
  return [];
}

/**
 * TODO (Yhank): detalle. GET /pokemon/{id}
 * @returns {Promise<{id, nombre, tipos:string[], stats:{hp,ataque,defensa,velocidad}, altura, peso}>}
 */
export async function obtenerPokemon(id) {
  return null;
}

/**
 * TODO (Yhank): especie. GET /pokemon-species/{id}
 * Descripción en español (flavor_text_entries con language.name === 'es') y año con ANIO_POR_GENERACION.
 * @returns {Promise<{descripcion:string, anio:number}>}
 */
export async function obtenerEspecie(id) {
  return { descripcion: '', anio: ANIO_POR_GENERACION['generation-i'] };
}
