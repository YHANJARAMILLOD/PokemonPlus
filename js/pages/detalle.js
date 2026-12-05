/**
 * pages/detalle.js — Dueño: Yhank · controla pages/pokemon.html
 * Lee ?id= de la URL, pide /pokemon/{id} y /pokemon-species/{id} (en paralelo con Promise.all)
 * y muestra: ilustración, nombre, número, tipos, descripción, altura, peso y barras de stats.
 */
import { obtenerPokemon, obtenerEspecie } from '../api/pokeapi.js';
import { artwork } from '../api/sprites.js';
import { crearBarra } from '../components/statBar.js';
import { $, mostrarMensaje } from '../utils/dom.js';

const id = Number(new URLSearchParams(location.search).get('id'));

/** TODO (Yhank) */
async function cargar() {
  mostrarMensaje($('#detalle'), `Ficha del Pokémon #${id || '?'} en construcción.`);
}

cargar();
