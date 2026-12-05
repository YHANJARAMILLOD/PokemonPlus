/**
 * pages/catalogo.js — Dueño: Yhank · controla index.html
 * 1. Fila "Los 151 en orden": paginada con la API (limit + offset).
 * 2. Una fila por tipo: cada una con su paginación (la lista sale de GET /type/{tipo}).
 * 3. Buscador por nombre o número.
 * 4. Clic en una tarjeta → ventana con la ficha (?id=25 en la URL).
 */
import { obtenerPaginaGen1, obtenerListaGen1, obtenerTiposDeTodos, TOTAL_GEN1 } from '../api/pokeapi.js';
import { crearFila } from '../components/typeRow.js';
import { paginar } from '../components/pagination.js';
import { renderFiltroTipos, TIPOS_GEN1 } from '../components/typeFilter.js';
import { crearModalFicha } from '../components/fichaModal.js';
import { $, mostrarMensaje, mostrarError, nombreBonito, normalizar, prefiereMenosMovimiento } from '../utils/dom.js';

const POR_FILA = 6;
const POR_PAGINA_BUSQUEDA = 12;
const TIPOS = Object.keys(TIPOS_GEN1);

const filas = $('#filas');
const navTipos = $('#tipos');
const resultados = $('#resultados');
const buscador = $('#buscador');

const ficha = crearModalFicha($('#ficha'));
const abrirFicha = (pokemon) => ficha.abrir(pokemon.id);

const plural = (n) => `${n} Pokémon`;

function irAFila(tipo) {
  const destino = document.getElementById(tipo ? `fila-${tipo}` : 'fila-todos');
  destino?.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth', block: 'start' });
  destino?.querySelector('.fila-titulo')?.focus({ preventScroll: true });
}

function pintarFilas(porTipo, conTipos) {
  const filaTodos = crearFila({
    id: 'fila-todos',
    titulo: 'Los 151 en orden',
    subtitulo: plural(TOTAL_GEN1),
    alAbrir: abrirFicha,
    obtenerPagina: async (pagina) => {
      const respuesta = await obtenerPaginaGen1(pagina, POR_FILA);
      return { ...respuesta, resultados: respuesta.resultados.map(conTipos) };
    },
  });

  const filasPorTipo = TIPOS.filter((tipo) => porTipo[tipo].length).map((tipo) =>
    crearFila({
      id: `fila-${tipo}`,
      tipo,
      titulo: TIPOS_GEN1[tipo],
      subtitulo: plural(porTipo[tipo].length),
      alAbrir: abrirFicha,
      obtenerPagina: async (pagina) => paginar(porTipo[tipo].map(conTipos), pagina, POR_FILA),
    }),
  );

  filas.replaceChildren(filaTodos, ...filasPorTipo);
  filas.querySelectorAll('.fila-titulo').forEach((h) => (h.tabIndex = -1));
}

function configurarBuscador(todos) {
  buscador.disabled = false;

  const pintar = () => {
    const consulta = normalizar(buscador.value.replace('#', ''));
    const buscando = consulta.length > 0;
    resultados.hidden = !buscando;
    filas.hidden = buscando;
    navTipos.hidden = buscando;
    if (!buscando) return;

    const esNumero = /^\d+$/.test(consulta);
    const encontrados = todos.filter((p) =>
      esNumero ? p.id === Number(consulta) : normalizar(nombreBonito(p.nombre)).includes(consulta),
    );

    if (!encontrados.length) {
      mostrarMensaje(
        resultados,
        esNumero
          ? `No hay ningún Pokémon con el número ${consulta} en la primera generación: van del 1 al ${TOTAL_GEN1}.`
          : `Ningún Pokémon de la primera generación se llama "${buscador.value.trim()}". Prueba con parte del nombre o con su número.`,
      );
      return;
    }

    resultados.replaceChildren(
      crearFila({
        id: 'fila-busqueda',
        titulo: `Resultados para "${buscador.value.trim()}"`,
        subtitulo: plural(encontrados.length),
        alAbrir: abrirFicha,
        obtenerPagina: async (pagina) => paginar(encontrados, pagina, POR_PAGINA_BUSQUEDA),
      }),
    );
  };

  buscador.addEventListener('input', pintar);
  buscador.form.addEventListener('submit', (evento) => evento.preventDefault());
  buscador.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && buscador.value) {
      buscador.value = '';
      pintar();
    }
  });
}

async function iniciar() {
  mostrarMensaje(filas, 'Cargando los 151 Pokémon…');
  try {
    const [{ porTipo, tiposDe }, todos] = await Promise.all([obtenerTiposDeTodos(TIPOS), obtenerListaGen1()]);
    const conTipos = (p) => ({ ...p, tipos: tiposDe.get(p.id) ?? [] });

    const conteos = Object.fromEntries(TIPOS.map((tipo) => [tipo, porTipo[tipo].length]));
    renderFiltroTipos(navTipos, irAFila, { conteos, textoTodos: 'Los 151' });
    pintarFilas(porTipo, conTipos);
    configurarBuscador(todos.map(conTipos));
  } catch {
    mostrarError(filas, 'No se pudo conectar con PokeAPI. Revisa tu conexión a internet.', iniciar);
  }
}

// Si alguien abre un enlace compartido (index.html?id=25), se abre su ficha de una vez
const idEnUrl = Number(new URLSearchParams(location.search).get('id'));
if (idEnUrl) ficha.abrir(idEnUrl);

iniciar();
