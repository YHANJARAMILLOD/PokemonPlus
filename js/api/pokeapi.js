/**
 * api/pokeapi.js — Dueño: Yhank
 * Todas las peticiones GET a PokeAPI (https://pokeapi.co/api/v2) con fetch + async/await.
 * Solo 1.ª generación: ids 1–151. Cada URL se pide una sola vez (caché en memoria).
 */

import { ataquesPara } from '../game/ataques.js';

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

const VERSIONES_GEN1 = new Set(['red-blue', 'yellow']);
const cacheAtaques = new Map();

function formatearSlug(slug) {
  return String(slug)
    .split('-')
    .filter(Boolean)
    .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1))
    .join(' ');
}

/** Detalle de un movimiento. GET /move/{id|name} */
export async function obtenerMovimiento(url, opciones) {
  const datos = await obtenerJSON(url, opciones);
  const nombre = datos.names?.find((n) => n.language.name === 'es')?.name ?? formatearSlug(datos.name);
  const efectoEn = datos.effect_entries?.find((e) => e.language.name === 'en');
  const textoEfecto = `${efectoEn?.short_effect ?? ''} ${efectoEn?.effect ?? ''}`;
  const retroceso = datos.meta?.drain < 0 ? Math.abs(datos.meta.drain) : 0;
  const seDebilita = /\buser faints\b/i.test(textoEfecto);
  const retrocesoSiFalla = /if the user misses.*recoil/i.test(textoEfecto);

  return {
    slug: datos.name,
    nombre,
    tipo: datos.type?.name ?? 'normal',
    poder: datos.power ?? 0,
    categoria: datos.damage_class?.name ?? 'physical',
    precision: datos.accuracy ?? 100,
    ...(retroceso ? { retroceso } : {}),
    ...(seDebilita ? { seDebilita: true } : {}),
    ...(retrocesoSiFalla ? { retrocesoSiFalla: true } : {}),
  };
}

/**
 * Ataques reales de Gen I (Rojo/Azul/Amarillo) disponibles para un Pokémon.
 * Prioriza movimientos aprendidos por nivel y de sus propios tipos (STAB), con respaldo si tiene < 2.
 * @returns {Promise<{slug?:string, nombre:string, tipo:string, poder:number, categoria:string, precision:number}[]>}
 */
export async function obtenerAtaquesPokemon(id) {
  if (!cacheAtaques.has(id)) {
    const promesa = (async () => {
      const datos = await obtenerJSON(`${API}/pokemon/${id}`);
      const tiposPokemon = [...datos.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name);

      const candidatos = datos.moves
        .map((entrada) => {
          const detallesGen1 = entrada.version_group_details.filter((v) =>
            VERSIONES_GEN1.has(v.version_group.name),
          );
          if (!detallesGen1.length) return null;
          const porNivel = detallesGen1.filter((v) => v.move_learn_method.name === 'level-up');
          return {
            url: entrada.move.url,
            porNivel: porNivel.length > 0,
            nivel: porNivel.length ? Math.max(...porNivel.map((v) => v.level_learned_at)) : 0,
          };
        })
        .filter(Boolean)
        .sort((a, b) => Number(b.porNivel) - Number(a.porNivel) || b.nivel - a.nivel)
        .slice(0, 24);

      const movimientos = [];
      for (let i = 0; i < candidatos.length; i += 8) {
        const lote = candidatos.slice(i, i + 8);
        const resultados = await Promise.allSettled(lote.map((c) => obtenerMovimiento(c.url)));
        for (const res of resultados) {
          if (res.status === 'fulfilled' && res.value.poder > 0) {
            movimientos.push(res.value);
          }
        }
      }

      const unicos = [];
      const vistos = new Set();
      for (const mov of movimientos) {
        const clave = mov.nombre.toLowerCase();
        if (vistos.has(clave)) continue;
        vistos.add(clave);
        unicos.push(mov);
      }

      unicos.sort((a, b) => {
        const stabA = tiposPokemon.includes(a.tipo) ? 1 : 0;
        const stabB = tiposPokemon.includes(b.tipo) ? 1 : 0;
        if (stabB !== stabA) return stabB - stabA;
        if (b.poder !== a.poder) return b.poder - a.poder;
        return a.nombre.localeCompare(b.nombre, 'es');
      });

      if (unicos.length < 2) {
        for (const respaldo of ataquesPara(tiposPokemon)) {
          const clave = respaldo.nombre.toLowerCase();
          if (vistos.has(clave)) continue;
          vistos.add(clave);
          unicos.push({ ...respaldo, categoria: 'physical', precision: 100 });
        }
      }

      return unicos;
    })();

    cacheAtaques.set(id, promesa);
    promesa.catch(() => cacheAtaques.delete(id));
  }
  return cacheAtaques.get(id);
}
