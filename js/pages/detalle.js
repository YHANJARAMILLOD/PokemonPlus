/**
 * pages/detalle.js — Dueño: Yhank · controla pages/pokemon.html
 * Versión de página completa de la ficha (la misma que sale en la ventana del catálogo).
 * Lee ?id= de la URL y pide /pokemon/{id} y /pokemon-species/{id} en paralelo.
 */
import { obtenerPokemon, obtenerEspecie, TOTAL_GEN1 } from '../api/pokeapi.js';
import { crearFicha } from '../components/pokemonDetail.js';
import { $, mostrarMensaje, mostrarError, nombreBonito, numeroPokedex } from '../utils/dom.js';

const id = Math.min(Math.max(1, Number(new URLSearchParams(location.search).get('id')) || 1), TOTAL_GEN1);
const contenedor = $('#detalle');

function enlacesVecinos() {
  const nav = $('#vecinos');
  const enlace = (destino, texto, etiqueta) => {
    const a = document.createElement('a');
    a.className = 'boton';
    a.href = `?id=${destino}`;
    a.textContent = texto;
    a.setAttribute('aria-label', etiqueta);
    return a;
  };
  if (id > 1) nav.append(enlace(id - 1, `‹ ${numeroPokedex(id - 1)}`, 'Pokémon anterior'));
  if (id < TOTAL_GEN1) nav.append(enlace(id + 1, `${numeroPokedex(id + 1)} ›`, 'Pokémon siguiente'));
}

async function cargar() {
  mostrarMensaje(contenedor, 'Cargando ficha…');
  try {
    const [pokemon, especie] = await Promise.all([obtenerPokemon(id), obtenerEspecie(id)]);
    document.title = `PokémonPlus: ${nombreBonito(pokemon.nombre)}`;
    contenedor.replaceChildren(crearFicha(pokemon, especie));
  } catch {
    mostrarError(contenedor, 'No se pudo cargar la ficha desde PokeAPI. Revisa tu conexión.', cargar);
  }
}

enlacesVecinos();
cargar();
