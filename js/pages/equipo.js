/**
 * pages/equipo.js — Dueño: Samu · controla pages/equipo.html
 * El jugador escribe su nombre y elige 6 Pokémon del catálogo (reutiliza card.js,
 * pagination.js y typeFilter.js de Yhank). Con 6 y nombre se habilita "Entrar":
 * guarda en localStorage (utils/storage.js) y va a lobby.html.
 */
import { obtenerPaginaGen1, obtenerPorTipo } from '../api/pokeapi.js';
import { crearTarjeta } from '../components/card.js';
import { renderPaginacion } from '../components/pagination.js';
import { renderFiltroTipos } from '../components/typeFilter.js';
import { crearCasilla } from '../components/teamSlot.js';
import { guardarEntrenador, leerEntrenador } from '../utils/storage.js';
import { $, mostrarMensaje } from '../utils/dom.js';

const MAX_EQUIPO = 6;
const equipo = leerEntrenador()?.equipo ?? [];

/** TODO (Samu): pintar 6 casillas, selector paginado, validar y guardar. */
function iniciar() {
  mostrarMensaje($('#selector'), 'Selector de equipo en construcción.');
}

iniciar();
