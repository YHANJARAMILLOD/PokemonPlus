/**
 * api/pokeapi.js — Dueño: Yhank
 * Todas las peticiones GET a PokeAPI (https://pokeapi.co/api/v2) con fetch + async/await.
 * Solo 1.ª generación: ids 1–151. Cada URL se pide una sola vez (caché en memoria).
 */

export const API = 'https://pokeapi.co/api/v2';
export const TOTAL_GEN1 = 151;
export const POR_PAGINA = 20;

/** "Año de publicación" de la tarjeta: la Gen I salió en 1996 (Pokémon Rojo y Verde). */
export const ANIO_POR_GENERACION = { 'generation-i': 1996 };

const cache = new Map();

/** GET genérico con manejo de errores y caché (guarda la promesa para no repetir peticiones). */
export async function obtenerJSON(url, opciones = {}) {
  if (!cache.has(url)) {
    const fetchOpciones = opciones.priority ? { priority: opciones.priority } : undefined;
    const promesa = (async () => {
      const respuesta = await fetch(url, fetchOpciones);
      if (!respuesta.ok) throw new Error(`PokeAPI respondió ${respuesta.status} en ${url}`);
      return respuesta.json();
    })();
    cache.set(url, promesa);
    promesa.catch(() => cache.delete(url)); // si falla, se puede reintentar
  }
  return cache.get(url);
}

/** ".../pokemon/25/" → 25 */
export const idDesdeUrl = (url) => Number(url.split('/').filter(Boolean).pop());

const aResumen = ({ name, url }) => ({ id: idDesdeUrl(url), nombre: name });

/**
 * Página de la Gen I usando la paginación de la API (limit + offset), sin pasar de 151.
 * @param {number} pagina      empieza en 1
 * @param {number} porPagina
 * @returns {Promise<{ resultados: {id:number, nombre:string}[], pagina:number, totalPaginas:number }>}
 */
export async function obtenerPaginaGen1(pagina = 1, porPagina = POR_PAGINA, opciones) {
  const totalPaginas = Math.ceil(TOTAL_GEN1 / porPagina);
  const actual = Math.min(Math.max(1, pagina), totalPaginas);
  const offset = (actual - 1) * porPagina;
  const limit = Math.min(porPagina, TOTAL_GEN1 - offset);
  const datos = await obtenerJSON(`${API}/pokemon?limit=${limit}&offset=${offset}`, opciones);
  return { resultados: datos.results.map(aResumen), pagina: actual, totalPaginas };
}

/** Los 151 (id y nombre) de una vez; lo usa el buscador. */
export async function obtenerListaGen1(opciones) {
  const datos = await obtenerJSON(`${API}/pokemon?limit=${TOTAL_GEN1}&offset=0`, opciones);
  return datos.results.map(aResumen);
}

/**
 * Pokémon de la Gen I que tienen un tipo, ordenados por número.
 * @param {string} tipo  nombre en la API, p. ej. "fire"
 * @returns {Promise<{id:number, nombre:string, slot:number}[]>}  slot 1 = tipo principal
 */
export async function obtenerPorTipo(tipo, opciones) {
  const datos = await obtenerJSON(`${API}/type/${tipo}`, opciones);
  return datos.pokemon
    .map(({ pokemon, slot }) => ({ ...aResumen(pokemon), slot }))
    .filter((p) => p.id <= TOTAL_GEN1)
    .sort((a, b) => a.id - b.id);
}

/**
 * Pide varios tipos en paralelo y arma:
 *  - porTipo: { fire: [...], water: [...] }
 *  - tiposDe: Map id → ['grass', 'poison'] (principal primero)
 */
export async function obtenerTiposDeTodos(tipos, opciones) {
  const listas = await Promise.all(tipos.map((tipo) => obtenerPorTipo(tipo, opciones)));
  const porTipo = {};
  const tiposDe = new Map();

  tipos.forEach((tipo, i) => {
    porTipo[tipo] = listas[i];
    for (const { id, slot } of listas[i]) {
      const actuales = tiposDe.get(id) ?? [];
      actuales[slot - 1] = tipo;
      tiposDe.set(id, actuales);
    }
  });
  for (const [id, lista] of tiposDe) tiposDe.set(id, lista.filter(Boolean));

  return { porTipo, tiposDe };
}

const NOMBRES_STATS = {
  hp: 'hp',
  attack: 'ataque',
  defense: 'defensa',
  'special-attack': 'ataqueEspecial',
  'special-defense': 'defensaEspecial',
  speed: 'velocidad',
};

/**
 * Detalle. GET /pokemon/{id}
 * @returns {Promise<{id, nombre, tipos:string[], stats:{hp,ataque,defensa,ataqueEspecial,defensaEspecial,velocidad},
 *                    altura:number, peso:number, arte:string, arteShiny:string, grito:string|null}>}
 *          altura en metros, peso en kilos.
 */
export async function obtenerPokemon(id) {
  const datos = await obtenerJSON(`${API}/pokemon/${id}`);
  const stats = {};
  for (const { stat, base_stat } of datos.stats) stats[NOMBRES_STATS[stat.name]] = base_stat;
  const arte = datos.sprites.other['official-artwork'];

  return {
    id: datos.id,
    nombre: datos.name,
    tipos: [...datos.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    stats,
    altura: datos.height / 10,
    peso: datos.weight / 10,
    arte: arte.front_default,
    arteShiny: arte.front_shiny,
    grito: datos.cries?.latest ?? datos.cries?.legacy ?? null,
  };
}

const limpiarTexto = (texto) => texto.replace(/[\n\f\r­]+/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Especie. GET /pokemon-species/{id}
 * Descripción y categoría en español (si no hay, en inglés) y año según la generación.
 * @returns {Promise<{descripcion:string, categoria:string, anio:number|null}>}
 */
export async function obtenerEspecie(id) {
  const datos = await obtenerJSON(`${API}/pokemon-species/${id}`);
  const enIdioma = (lista, idioma) => lista.filter((x) => x.language.name === idioma);
  const textos = enIdioma(datos.flavor_text_entries, 'es');
  const texto = (textos.length ? textos : enIdioma(datos.flavor_text_entries, 'en')).at(-1);
  const categoria = (enIdioma(datos.genera, 'es')[0] ?? enIdioma(datos.genera, 'en')[0])?.genus ?? '';

  return {
    descripcion: texto ? limpiarTexto(texto.flavor_text) : '',
    categoria,
    anio: ANIO_POR_GENERACION[datos.generation.name] ?? null,
  };
}
