/**
 * pages/catalogo.js — Dueño: Yhank · controla index.html
 * Flujo: filtro de tipos → pedir página (o tipo) a la API → crear tarjetas → paginación.
 */
import { obtenerPaginaGen1, obtenerPorTipo, POR_PAGINA } from '../api/pokeapi.js';
import { crearTarjeta } from '../components/card.js';
import { renderPaginacion } from '../components/pagination.js';
import { renderFiltroTipos } from '../components/typeFilter.js';
import { $, mostrarMensaje } from '../utils/dom.js';

const estado = { pagina: 1, tipo: null };

/** TODO (Yhank): pedir datos, pintar tarjetas (clic → pokemon.html?id=) y la paginación. */
async function cargar() {
  mostrarMensaje($('#catalogo'), 'Catálogo en construcción: aquí van los 151 Pokémon.');
}

renderFiltroTipos($('#filtros'), (tipo) => {
  estado.tipo = tipo;
  estado.pagina = 1;
  cargar();
});
cargar();
