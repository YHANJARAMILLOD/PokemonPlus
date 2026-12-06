/**
 * pages/catalogo.js — Dueño: Yhank · controla index.html
 * 1. Fila "Los 151 en orden": paginada con la API (limit + offset), carga prioritaria al abrir.
 * 2. Una fila por tipo: diferida hasta acercarse al viewport o pulsar su botón, con su paginación.
 * 3. Buscador por nombre o número con debounce.
 * 4. Clic en una tarjeta → ventana con la ficha (?id=25 en la URL).
 */
import { obtenerPaginaGen1, obtenerListaGen1, obtenerPorTipo, TOTAL_GEN1 } from '../api/pokeapi.js';
import { crearFila, cargarFila, actualizarConteoFila, enriquecerTiposFila } from '../components/typeRow.js';
import { paginar } from '../components/pagination.js';
import { renderFiltroTipos, actualizarConteoTipo, TIPOS_GEN1 } from '../components/typeFilter.js';
import { crearModalFicha } from '../components/fichaModal.js';
import { $, mostrarMensaje, nombreBonito, normalizar, prefiereMenosMovimiento } from '../utils/dom.js';

const POR_FILA = 6;
const POR_PAGINA_BUSQUEDA = 12;
const TIPOS = Object.keys(TIPOS_GEN1);
const LOTES_TIPOS = [
  ['grass', 'poison', 'fire', 'flying'],
  ['water', 'bug', 'normal', 'electric'],
  ['ground', 'fairy', 'fighting', 'psychic'],
  ['rock', 'steel', 'ice', 'ghost', 'dragon'],
];

const filas = $('#filas');
const navTipos = $('#tipos');
const resultados = $('#resultados');
const buscador = $('#buscador');

const ficha = crearModalFicha($('#ficha'));
const abrirFicha = (pokemon) => ficha.abrir(pokemon.id);

const plural = (n) => `${n} Pokémon`;

const slotsPorId = new Map();
const tiposRegistrados = new Set();
const filasPorTipo = new Map();
let filaTodos = null;
let filaBusqueda = null;

function cederAlNavegador() {
  if (typeof scheduler !== 'undefined' && typeof scheduler.yield === 'function') {
    return scheduler.yield();
  }
  return new Promise((resolver) => setTimeout(resolver, 0));
}

const tiposDeId = (id) => (slotsPorId.get(id) ?? []).filter(Boolean);

function conTipos(pokemon, tipoRespaldo) {
  const tipos = tiposDeId(pokemon.id);
  return {
    ...pokemon,
    tipos: tipos.length ? tipos : tipoRespaldo ? [tipoRespaldo] : [],
  };
}

function registrarTipo(tipo, lista) {
  if (tiposRegistrados.has(tipo)) return;
  tiposRegistrados.add(tipo);

  for (const { id, slot } of lista) {
    const actuales = slotsPorId.get(id) ?? [];
    actuales[slot - 1] = tipo;
    slotsPorId.set(id, actuales);
  }

  actualizarConteoTipo(navTipos, tipo, lista.length);
  const fila = filasPorTipo.get(tipo);
  if (!fila) return;
  if (lista.length === 0) {
    fila.hidden = true;
  } else {
    actualizarConteoFila(fila, plural(lista.length));
  }
}

async function cargarTipo(tipo, opciones = {}) {
  const lista = await obtenerPorTipo(tipo, opciones);
  registrarTipo(tipo, lista);
  return lista;
}

function refrescarTiposVisibles() {
  if (filaTodos) enriquecerTiposFila(filaTodos, tiposDeId);
  for (const fila of filasPorTipo.values()) {
    enriquecerTiposFila(fila, tiposDeId);
  }
  if (filaBusqueda) enriquecerTiposFila(filaBusqueda, tiposDeId);
}

function irAFila(tipo) {
  const destino = document.getElementById(tipo ? `fila-${tipo}` : 'fila-todos');
  if (!destino) return;
  cargarFila(destino);
  destino.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth', block: 'start' });
  destino.querySelector('.fila-titulo')?.focus({ preventScroll: true });
}

function pintarFilas() {
  filaTodos = crearFila({
    id: 'fila-todos',
    titulo: 'Los 151 en orden',
    subtitulo: plural(TOTAL_GEN1),
    prioritaria: true,
    diferir: false,
    alAbrir: abrirFicha,
    obtenerPagina: async (pagina, opciones) => {
      const respuesta = await obtenerPaginaGen1(pagina, POR_FILA, opciones);
      return { ...respuesta, resultados: respuesta.resultados.map((p) => conTipos(p)) };
    },
  });

  filasPorTipo.clear();
  for (const tipo of TIPOS) {
    const fila = crearFila({
      id: `fila-${tipo}`,
      tipo,
      titulo: TIPOS_GEN1[tipo],
      subtitulo: '',
      diferir: true,
      prioritaria: false,
      alAbrir: abrirFicha,
      obtenerPagina: async (pagina, opciones) => {
        const lista = await cargarTipo(tipo, opciones);
        return paginar(lista.map((p) => conTipos(p, tipo)), pagina, POR_FILA);
      },
    });
    filasPorTipo.set(tipo, fila);
  }

  filas.replaceChildren(filaTodos, ...filasPorTipo.values());
  filas.querySelectorAll('.fila-titulo').forEach((h) => (h.tabIndex = -1));
}

function configurarBuscador(todos) {
  buscador.disabled = false;
  let temporizador = null;

  const pintar = () => {
    const consulta = normalizar(buscador.value.replace('#', ''));
    const buscando = consulta.length > 0;
    resultados.hidden = !buscando;
    filas.hidden = buscando;
    navTipos.hidden = buscando;
    if (!buscando) {
      filaBusqueda = null;
      return;
    }

    const esNumero = /^\d+$/.test(consulta);
    const encontrados = todos.filter((p) =>
      esNumero ? p.id === Number(consulta) : normalizar(nombreBonito(p.nombre)).includes(consulta),
    );

    if (!encontrados.length) {
      filaBusqueda = null;
      mostrarMensaje(
        resultados,
        esNumero
          ? `No hay ningún Pokémon con el número ${consulta} en la primera generación: van del 1 al ${TOTAL_GEN1}.`
          : `Ningún Pokémon de la primera generación se llama "${buscador.value.trim()}". Prueba con parte del nombre o con su número.`,
      );
      return;
    }

    filaBusqueda = crearFila({
      id: 'fila-busqueda',
      titulo: `Resultados para "${buscador.value.trim()}"`,
      subtitulo: plural(encontrados.length),
      alAbrir: abrirFicha,
      obtenerPagina: async (pagina) => paginar(encontrados.map((p) => conTipos(p)), pagina, POR_PAGINA_BUSQUEDA),
    });
    resultados.replaceChildren(filaBusqueda);
  };

  buscador.addEventListener('input', () => {
    clearTimeout(temporizador);
    if (!buscador.value.trim()) {
      pintar();
      return;
    }
    temporizador = setTimeout(pintar, 150);
  });
  buscador.form.addEventListener('submit', (evento) => evento.preventDefault());
  buscador.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && buscador.value) {
      clearTimeout(temporizador);
      buscador.value = '';
      pintar();
    }
  });
}

async function cargarTiposEnSegundoPlano() {
  for (const lote of LOTES_TIPOS) {
    await Promise.allSettled(lote.map((tipo) => cargarTipo(tipo, { priority: 'low' })));
    refrescarTiposVisibles();
    await cederAlNavegador();
  }
}

async function iniciar() {
  renderFiltroTipos(navTipos, irAFila, { textoTodos: 'Los 151' });
  pintarFilas();

  // Habilita el buscador en paralelo sin bloquear la primera fila
  obtenerListaGen1({ priority: 'low' }).then(configurarBuscador).catch(() => {});

  try {
    await obtenerPaginaGen1(1, POR_FILA);
    await cargarTiposEnSegundoPlano();
  } catch {
    // filaTodos ya muestra su propio mensaje y botón de reintento
  }
}

// Si alguien abre un enlace compartido (index.html?id=25), se abre su ficha de una vez
const idEnUrl = Number(new URLSearchParams(location.search).get('id'));
if (idEnUrl) ficha.abrir(idEnUrl);

iniciar();
