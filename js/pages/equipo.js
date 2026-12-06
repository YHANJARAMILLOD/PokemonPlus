/**
 * pages/equipo.js — Dueño: Samu · controla pages/equipo.html
 * El jugador escribe su nombre, explora los 151 Pokémon, consulta su ficha y elige
 * hasta 4 ataques reales por cada uno de los 6 Pokémon de su equipo.
 */
import {
  obtenerPaginaGen1,
  obtenerListaGen1,
  obtenerPorTipo,
  obtenerPokemon,
  obtenerEspecie,
  obtenerAtaquesPokemon,
  TOTAL_GEN1,
} from '../api/pokeapi.js';
import { precargarArtworks } from '../api/sprites.js';
import { crearTarjeta, actualizarTiposTarjeta } from '../components/card.js';
import { renderPaginacion, paginar } from '../components/pagination.js';
import {
  renderFiltroTipos,
  actualizarConteoTipo,
  marcarTipoActivo,
  crearChipTipo,
  nombreTipo,
  TIPOS_GEN1,
} from '../components/typeFilter.js';
import { crearBarra, NOMBRES_STATS } from '../components/statBar.js';
import { crearCasilla } from '../components/teamSlot.js';
import { ataquesPara } from '../game/ataques.js';
import { equipoAleatorio } from '../game/ia.js';
import { guardarEntrenador, leerEntrenador, TAMANIO_EQUIPO, MAX_ATAQUES } from '../utils/storage.js';
import { $, el, mostrarMensaje, mostrarError, nombreBonito, numeroPokedex, normalizar } from '../utils/dom.js';

const POR_PAGINA = 12;
const TIPOS = Object.keys(TIPOS_GEN1);
const LOTES_TIPOS = [
  ['grass', 'poison', 'fire', 'flying'],
  ['water', 'bug', 'normal', 'electric'],
  ['ground', 'fairy', 'fighting', 'psychic'],
  ['rock', 'steel', 'ice', 'ghost', 'dragon'],
];
const ETIQUETA_CATEGORIA = { physical: 'Físico', special: 'Especial', status: 'Estado' };

const formEntrenador = $('#form-entrenador');
const inputNombre = $('#nombre');
const errorNombre = $('#nombre-error');
const conteoEquipo = $('#conteo-equipo');
const estadoEquipo = $('#estado-equipo');
const contenedorEquipo = $('#equipo');
const botonAleatorio = $('#equipo-aleatorio');
const botonEntrar = $('#entrar');

const formBuscador = $('#form-buscador');
const buscador = $('#buscar-pokemon');
const filtros = $('#filtros');
const selector = $('#selector');
const paginacion = $('#paginacion');
const dialogo = $('#modal-pokemon');

const slotsPorId = new Map();
const tiposRegistrados = new Set();
const nombresPorId = new Map();
const paginasPrecargadas = new Set();

let equipo = [];
let todos = [];
let filtroTipo = null;
let consulta = '';
let paginaActual = 1;
let ultimoPedidoLista = 0;
let idModalActual = null;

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

function extraerDatosAtaque({ nombre, tipo, poder, retroceso, seDebilita, retrocesoSiFalla }) {
  return {
    nombre,
    tipo,
    poder: Number(poder),
    ...(Number(retroceso) > 0 ? { retroceso: Math.round(Number(retroceso)) } : {}),
    ...(seDebilita ? { seDebilita: true } : {}),
    ...(retrocesoSiFalla ? { retrocesoSiFalla: true } : {}),
  };
}

function etiquetaRiesgoAtaque(ataque) {
  if (ataque?.seDebilita) return 'Debilita al usuario';
  if (ataque?.retroceso > 0) return `Retroceso ${ataque.retroceso} %`;
  if (ataque?.retrocesoSiFalla) return 'Daño si falla';
  return '';
}

function sugerirAtaques(disponibles, tiposPokemon = []) {
  const ordenados = [...disponibles].sort((a, b) => Number(Boolean(a.seDebilita)) - Number(Boolean(b.seDebilita)));
  const elegidos = [];
  const usados = new Set();

  // Primero el mejor ataque de cada tipo propio o distinto para dar variedad
  for (const tipo of tiposPokemon) {
    const mejor = ordenados.find((a) => a.tipo === tipo && !usados.has(a.nombre));
    if (mejor) {
      elegidos.push(mejor);
      usados.add(mejor.nombre);
    }
    if (elegidos.length >= MAX_ATAQUES) break;
  }

  for (const ataque of ordenados) {
    if (elegidos.length >= MAX_ATAQUES) break;
    if (usados.has(ataque.nombre)) continue;
    if (elegidos.length < 2 || !elegidos.some((e) => e.tipo === ataque.tipo)) {
      elegidos.push(ataque);
      usados.add(ataque.nombre);
    }
  }

  for (const ataque of ordenados) {
    if (elegidos.length >= MAX_ATAQUES) break;
    if (usados.has(ataque.nombre)) continue;
    elegidos.push(ataque);
    usados.add(ataque.nombre);
  }

  return elegidos.map(extraerDatosAtaque);
}

function anunciarEquipo(texto, esAlerta = false) {
  estadoEquipo.textContent = texto;
  estadoEquipo.classList.toggle('alerta', esAlerta);
}

function marcarTarjetasEnEquipo() {
  const mapaEquipo = new Map(equipo.map((p) => [p.id, p]));
  for (const tarjeta of selector.querySelectorAll('.card')) {
    const id = Number(tarjeta.dataset.pokemonId);
    const miembro = mapaEquipo.get(id);
    tarjeta.classList.toggle('en-equipo', Boolean(miembro));
    let badge = tarjeta.querySelector('.card-badge-equipo');
    if (miembro) {
      if (!badge) {
        badge = el('span', 'card-badge-equipo');
        tarjeta.prepend(badge);
      }
      badge.textContent = `En equipo · ${miembro.ataques.length}/4`;
    } else {
      badge?.remove();
    }
  }
}

function renderEquipo() {
  const casillas = Array.from({ length: TAMANIO_EQUIPO }, (_, indice) =>
    crearCasilla(equipo[indice] ?? null, {
      indice,
      alEditar: (pokemon) => abrirModal(pokemon.id),
      alQuitar: (_, idx) => quitarDelEquipo(idx),
    }),
  );
  contenedorEquipo.replaceChildren(...casillas);
  conteoEquipo.textContent = `${equipo.length} / ${TAMANIO_EQUIPO} Pokémon`;
  marcarTarjetasEnEquipo();
}

function quitarDelEquipo(indice) {
  const eliminado = equipo[indice];
  if (!eliminado) return;
  equipo.splice(indice, 1);
  renderEquipo();
  anunciarEquipo(`${nombreBonito(eliminado.nombre)} salió del equipo.`);
}

function mostrarEsqueletos() {
  const nodos = Array.from({ length: POR_PAGINA }, () => {
    const caja = el('div', 'card-esqueleto');
    caja.setAttribute('aria-hidden', 'true');
    return caja;
  });
  selector.replaceChildren(...nodos);
}

function registrarTipo(tipo, lista) {
  if (tiposRegistrados.has(tipo)) return;
  tiposRegistrados.add(tipo);

  for (const { id, nombre, slot } of lista) {
    if (nombre && !nombresPorId.has(id)) nombresPorId.set(id, nombre);
    const actuales = slotsPorId.get(id) ?? [];
    actuales[slot - 1] = tipo;
    slotsPorId.set(id, actuales);
  }

  actualizarConteoTipo(filtros, tipo, lista.length);
  refrescarTiposVisibles();
}

async function cargarTipo(tipo, opciones = {}) {
  const lista = await obtenerPorTipo(tipo, opciones);
  registrarTipo(tipo, lista);
  return lista;
}

function refrescarTiposVisibles() {
  for (const tarjeta of selector.querySelectorAll('.card')) {
    const id = Number(tarjeta.dataset.pokemonId);
    actualizarTiposTarjeta(tarjeta, tiposDeId(id));
  }

  let cambioEquipo = false;
  for (const miembro of equipo) {
    const tipos = tiposDeId(miembro.id);
    if (tipos.length && miembro.tipos.join(',') !== tipos.join(',')) {
      miembro.tipos = tipos;
      if (!miembro.ataques.length) miembro.ataques = ataquesPara(tipos);
      cambioEquipo = true;
    }
    const nombreReal = nombresPorId.get(miembro.id);
    if (nombreReal && miembro.nombre !== nombreReal) {
      miembro.nombre = nombreReal;
      cambioEquipo = true;
    }
  }
  if (cambioEquipo) renderEquipo();
}

async function obtenerResultadosPagina(pagina, opciones) {
  if (consulta) {
    const esNumero = /^\d+$/.test(consulta);
    const encontrados = todos.filter((p) =>
      esNumero ? p.id === Number(consulta) : normalizar(nombreBonito(p.nombre)).includes(consulta),
    );
    if (!encontrados.length) return { resultados: [], pagina: 1, totalPaginas: 1, vacioPorBusqueda: true };
    return paginar(
      encontrados.map((p) => conTipos(p)),
      pagina,
      POR_PAGINA,
    );
  }

  if (filtroTipo) {
    const lista = await cargarTipo(filtroTipo, opciones);
    return paginar(
      lista.map((p) => conTipos(p, filtroTipo)),
      pagina,
      POR_PAGINA,
    );
  }

  const respuesta = await obtenerPaginaGen1(pagina, POR_PAGINA, opciones);
  return {
    ...respuesta,
    resultados: respuesta.resultados.map((p) => {
      if (p.nombre && !nombresPorId.has(p.id)) nombresPorId.set(p.id, p.nombre);
      return conTipos(p);
    }),
  };
}

async function precargarPagina(destino, totalPaginas) {
  if (destino < 1 || destino > totalPaginas || destino === paginaActual) return;
  const clave = `${filtroTipo ?? 'todos'}:${consulta}:${destino}`;
  if (paginasPrecargadas.has(clave)) return;
  paginasPrecargadas.add(clave);
  try {
    const respuesta = await obtenerResultadosPagina(destino, { priority: 'low' });
    precargarArtworks(respuesta.resultados.map((p) => p.id));
  } catch {
    paginasPrecargadas.delete(clave);
  }
}

async function cargarPagina(pagina = 1) {
  const pedido = ++ultimoPedidoLista;
  selector.setAttribute('aria-busy', 'true');
  if (!selector.querySelector('.card, .card-esqueleto')) mostrarEsqueletos();

  try {
    const { resultados, pagina: actual, totalPaginas, vacioPorBusqueda } = await obtenerResultadosPagina(pagina);
    if (pedido !== ultimoPedidoLista) return;

    paginaActual = actual;
    if (vacioPorBusqueda) {
      paginacion.replaceChildren();
      mostrarMensaje(
        selector,
        `No se encontró ningún Pokémon de Gen I para "${buscador.value.trim()}".`,
      );
      return;
    }

    const prioritaria = actual === 1 && !filtroTipo && !consulta;
    selector.replaceChildren(
      ...resultados.map((pokemon, i) =>
        crearTarjeta(pokemon, {
          href: `pokemon.html?id=${pokemon.id}`,
          prioridad: prioritaria ? (i < 2 ? 'alta' : 'visible') : 'diferida',
          alHacerClic: (p) => abrirModal(p.id),
        }),
      ),
    );
    marcarTarjetasEnEquipo();

    renderPaginacion(paginacion, {
      paginaActual: actual,
      totalPaginas,
      alCambiar: cargarPagina,
      etiqueta: 'Páginas de Pokémon disponibles',
      alPrevisualizar: (destino) => precargarPagina(destino, totalPaginas),
    });

    if (actual < totalPaginas) {
      const imgs = Array.from(selector.querySelectorAll('img'));
      await Promise.allSettled(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((r) => {
                img.addEventListener('load', r, { once: true });
                img.addEventListener('error', r, { once: true });
              }),
        ),
      );
      if (pedido === ultimoPedidoLista) {
        const disparar = () => precargarPagina(actual + 1, totalPaginas);
        if (typeof requestIdleCallback === 'function') requestIdleCallback(disparar, { timeout: 1500 });
        else setTimeout(disparar, 250);
      }
    }
  } catch {
    if (pedido !== ultimoPedidoLista) return;
    paginacion.replaceChildren();
    mostrarError(selector, 'No se pudo cargar el catálogo desde PokeAPI. Revisa tu conexión.', () =>
      cargarPagina(pagina),
    );
  } finally {
    if (pedido === ultimoPedidoLista) selector.removeAttribute('aria-busy');
  }
}

function seleccionarTipo(tipo) {
  filtroTipo = tipo;
  marcarTipoActivo(filtros, tipo);
  cargarPagina(1);
}

function configurarBuscador(listaGen1) {
  todos = listaGen1;
  for (const p of todos) {
    if (!nombresPorId.has(p.id)) nombresPorId.set(p.id, p.nombre);
  }
  refrescarTiposVisibles();
  buscador.disabled = false;

  let temporizador = null;
  const aplicarBusqueda = () => {
    consulta = normalizar(buscador.value.replace('#', ''));
    cargarPagina(1);
  };

  buscador.addEventListener('input', () => {
    clearTimeout(temporizador);
    if (!buscador.value.trim()) {
      aplicarBusqueda();
      return;
    }
    temporizador = setTimeout(aplicarBusqueda, 150);
  });

  formBuscador.addEventListener('submit', (evento) => evento.preventDefault());
  buscador.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && buscador.value) {
      clearTimeout(temporizador);
      buscador.value = '';
      aplicarBusqueda();
    }
  });
}

// ---------- Modal de información y selección de hasta 4 ataques ----------
function configurarLightDismiss(nodoDialogo) {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const fuera = (e) => {
    const r = nodoDialogo.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let presionoFuera = false;
  nodoDialogo.addEventListener('pointerdown', (e) => {
    presionoFuera = fuera(e);
  });
  nodoDialogo.addEventListener('pointerup', (e) => {
    if (presionoFuera && fuera(e)) nodoDialogo.close();
  });
}

function construirColumnaInfo(pokemon, especie) {
  const info = el('div', 'modal-info');
  const nombre = nombreBonito(pokemon.nombre);

  const arte = el('div', `modal-arte tipo-${pokemon.tipos[0] ?? 'normal'}`);
  const img = el('img');
  img.src = pokemon.arte;
  img.alt = `Ilustración de ${nombre}`;
  img.width = 240;
  img.height = 240;
  img.decoding = 'async';
  img.fetchPriority = 'high';

  const tipos = el('div', 'modal-tipos');
  tipos.append(...pokemon.tipos.map(crearChipTipo));
  arte.append(img, tipos);

  const datos = el('dl', 'modal-datos');
  const agregarDato = (etiqueta, valor) => {
    const g = el('div');
    g.append(el('dt', '', etiqueta), el('dd', '', valor));
    return g;
  };
  datos.append(
    agregarDato('Altura', `${pokemon.altura.toLocaleString('es-CO', { maximumFractionDigits: 1 })} m`),
    agregarDato('Peso', `${pokemon.peso.toLocaleString('es-CO', { maximumFractionDigits: 1 })} kg`),
  );

  const stats = el('div', 'modal-stats');
  for (const [clave, etiqueta] of Object.entries(NOMBRES_STATS)) {
    stats.append(crearBarra(etiqueta, pokemon.stats[clave] ?? 0));
  }

  info.append(
    arte,
    el('p', 'modal-descripcion', especie.descripcion || 'Sin descripción en PokeAPI.'),
    datos,
    stats,
  );
  return info;
}

function construirColumnaAtaques(pokemon, ataquesDisponibles, miembroExistente, indiceEquipo) {
  const panel = el('div', 'modal-ataques');

  // Combinar lista real con posibles ataques ya guardados que no aparezcan en el primer corte
  const listaOpciones = [...ataquesDisponibles];
  const nombresEnLista = new Set(listaOpciones.map((a) => a.nombre.toLowerCase()));
  if (miembroExistente?.ataques?.length) {
    for (const guardado of [...miembroExistente.ataques].reverse()) {
      if (!nombresEnLista.has(guardado.nombre.toLowerCase())) {
        listaOpciones.unshift({ ...guardado, categoria: 'physical', precision: 100 });
        nombresEnLista.add(guardado.nombre.toLowerCase());
      }
    }
  }

  const preseleccionados = new Set(
    (miembroExistente?.ataques?.length
      ? miembroExistente.ataques
      : sugerirAtaques(listaOpciones, pokemon.tipos)
    ).map((a) => a.nombre.toLowerCase()),
  );

  const fieldset = el('fieldset', 'selector-ataques');
  const cabeza = el('div', 'ataques-cabeza');
  const leyenda = el('legend', '', 'Elige hasta 4 ataques');
  const herramientas = el('div', 'ataques-herramientas');
  const contador = el('span', 'ataques-contador', '0 / 4');
  const botonSugerir = el('button', 'boton', 'Sugerir 4');
  botonSugerir.type = 'button';
  herramientas.append(contador, botonSugerir);
  cabeza.append(leyenda, herramientas);

  const nota = el('p', 'ataques-nota');
  const lista = el('div', 'lista-ataques');
  const modalError = el('p', 'error-msg');
  modalError.setAttribute('role', 'alert');

  const checkboxes = [];

  for (const ataque of listaOpciones) {
    const opcion = el('label', `opcion-ataque tipo-${ataque.tipo}`);
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = preseleccionados.has(ataque.nombre.toLowerCase());
    check.dataset.ataqueNombre = ataque.nombre;
    check.dataset.ataqueTipo = ataque.tipo;
    check.dataset.ataquePoder = String(ataque.poder);
    if (ataque.retroceso > 0) check.dataset.ataqueRetroceso = String(ataque.retroceso);
    if (ataque.seDebilita) check.dataset.ataqueSeDebilita = 'true';
    if (ataque.retrocesoSiFalla) check.dataset.ataqueRetrocesoSiFalla = 'true';

    const detalle = el('span', 'opcion-ataque-info');
    detalle.append(el('span', 'opcion-ataque-nombre', ataque.nombre));

    const meta = el('span', 'opcion-ataque-meta');
    meta.append(
      crearChipTipo(ataque.tipo),
      el('span', '', `Poder ${ataque.poder}`),
      el('span', '', ETIQUETA_CATEGORIA[ataque.categoria] ?? 'Físico'),
    );
    const riesgo = etiquetaRiesgoAtaque(ataque);
    if (riesgo) meta.append(el('span', 'ataque-riesgo', riesgo));
    detalle.append(meta);

    opcion.append(check, detalle);
    lista.append(opcion);
    checkboxes.push(check);
  }

  function sincronizarLimite() {
    const marcados = checkboxes.filter((c) => c.checked);
    contador.textContent = `${marcados.length} / ${MAX_ATAQUES}`;
    const llegoAlMaximo = marcados.length >= MAX_ATAQUES;

    for (const c of checkboxes) {
      c.disabled = llegoAlMaximo && !c.checked;
    }

    if (llegoAlMaximo) {
      nota.textContent = `Máximo ${MAX_ATAQUES} ataques seleccionados. Desmarca uno para elegir otro.`;
    } else if (marcados.length === 0) {
      nota.textContent = 'Selecciona entre 1 y 4 ataques para este Pokémon.';
    } else {
      nota.textContent = `Puedes elegir ${MAX_ATAQUES - marcados.length} ataque(s) más.`;
    }

    if (marcados.length > 0) {
      modalError.textContent = '';
      modalError.classList.remove('visible');
    }
  }

  for (const c of checkboxes) {
    c.addEventListener('change', sincronizarLimite);
  }

  botonSugerir.addEventListener('click', () => {
    const sugeridos = new Set(sugerirAtaques(listaOpciones, pokemon.tipos).map((a) => a.nombre.toLowerCase()));
    for (const c of checkboxes) {
      c.checked = sugeridos.has(c.dataset.ataqueNombre.toLowerCase());
    }
    sincronizarLimite();
  });

  sincronizarLimite();
  fieldset.append(cabeza, nota, lista);

  const pie = el('div', 'modal-pie');
  const equipoLleno = indiceEquipo === -1 && equipo.length >= TAMANIO_EQUIPO;
  if (equipoLleno) {
    nota.textContent = `Tu equipo ya tiene ${TAMANIO_EQUIPO} Pokémon. Quita uno para agregar a ${nombreBonito(pokemon.nombre)}.`;
  }

  if (indiceEquipo >= 0) {
    const botonQuitar = el('button', 'boton', 'Quitar del equipo');
    botonQuitar.type = 'button';
    botonQuitar.addEventListener('click', () => {
      quitarDelEquipo(indiceEquipo);
      dialogo.close();
    });
    pie.append(botonQuitar);
  }

  const botonConfirmar = el(
    'button',
    'boton boton-principal',
    indiceEquipo >= 0 ? 'Guardar ataques' : 'Agregar al equipo',
  );
  botonConfirmar.type = 'button';
  botonConfirmar.disabled = equipoLleno;

  botonConfirmar.addEventListener('click', () => {
    const elegidos = checkboxes
      .filter((c) => c.checked)
      .slice(0, MAX_ATAQUES)
      .map((c) =>
        extraerDatosAtaque({
          nombre: c.dataset.ataqueNombre,
          tipo: c.dataset.ataqueTipo,
          poder: Number(c.dataset.ataquePoder),
          retroceso: Number(c.dataset.ataqueRetroceso ?? 0),
          seDebilita: c.dataset.ataqueSeDebilita === 'true',
          retrocesoSiFalla: c.dataset.ataqueRetrocesoSiFalla === 'true',
        }),
      );

    if (elegidos.length < 1) {
      modalError.textContent = 'Debes seleccionar al menos 1 ataque antes de guardar.';
      modalError.classList.add('visible');
      checkboxes[0]?.focus();
      return;
    }

    if (indiceEquipo >= 0) {
      equipo[indiceEquipo] = {
        ...equipo[indiceEquipo],
        nombre: pokemon.nombre,
        tipos: pokemon.tipos,
        ataques: elegidos,
      };
      anunciarEquipo(`Se actualizaron los ataques de ${nombreBonito(pokemon.nombre)}.`);
    } else if (equipo.length < TAMANIO_EQUIPO) {
      equipo.push({
        id: pokemon.id,
        nombre: pokemon.nombre,
        tipos: pokemon.tipos,
        ataques: elegidos,
      });
      anunciarEquipo(`${nombreBonito(pokemon.nombre)} se unió al equipo (${equipo.length}/${TAMANIO_EQUIPO}).`);
    }

    renderEquipo();
    dialogo.close();
  });

  pie.append(botonConfirmar);
  panel.append(fieldset, modalError, pie);
  return panel;
}

async function abrirModal(id) {
  idModalActual = id;
  const nombreConocido = nombresPorId.get(id);
  const tituloTexto = nombreConocido
    ? `${numeroPokedex(id)} ${nombreBonito(nombreConocido)}`
    : `Pokémon ${numeroPokedex(id)}`;

  const barra = el('div', 'modal-barra');
  const titulo = el('h1', 'modal-titulo', tituloTexto);
  titulo.id = 'modal-pokemon-titulo';
  const cerrar = el('button', 'boton', 'Cerrar');
  cerrar.type = 'button';
  cerrar.addEventListener('click', () => dialogo.close());
  barra.append(titulo, cerrar);

  const cuerpo = el('div', 'modal-cuerpo');
  mostrarMensaje(cuerpo, 'Cargando información y ataques disponibles…');
  dialogo.replaceChildren(barra, cuerpo);

  if (!dialogo.open) dialogo.showModal();
  cerrar.focus();

  try {
    const [pokemon, especie] = await Promise.all([obtenerPokemon(id), obtenerEspecie(id)]);
    if (id !== idModalActual) return;

    nombresPorId.set(id, pokemon.nombre);
    titulo.textContent = `${numeroPokedex(id)} ${nombreBonito(pokemon.nombre)}`;

    const columnaInfo = construirColumnaInfo(pokemon, especie);
    const columnaAtaquesCargando = el('div', 'modal-ataques');
    mostrarMensaje(columnaAtaquesCargando, 'Cargando ataques reales de PokeAPI…');
    cuerpo.replaceChildren(columnaInfo, columnaAtaquesCargando);

    const ataquesDisponibles = await obtenerAtaquesPokemon(id);
    if (id !== idModalActual) return;

    const indiceEquipo = equipo.findIndex((p) => p.id === id);
    const miembroExistente = indiceEquipo >= 0 ? equipo[indiceEquipo] : null;
    const columnaAtaques = construirColumnaAtaques(pokemon, ataquesDisponibles, miembroExistente, indiceEquipo);
    cuerpo.replaceChildren(columnaInfo, columnaAtaques);
  } catch {
    if (id !== idModalActual) return;
    mostrarError(cuerpo, 'No se pudo cargar la información del Pokémon desde PokeAPI.', () => abrirModal(id));
  }
}

// ---------- Equipo aleatorio y validación del formulario ----------
async function generarEquipoAleatorio() {
  botonAleatorio.disabled = true;
  const textoOriginal = botonAleatorio.textContent;
  botonAleatorio.textContent = 'Armando equipo…';

  try {
    const ids = equipoAleatorio(TAMANIO_EQUIPO);
    const nuevos = await Promise.all(
      ids.map(async (id) => {
        const tiposConocidos = tiposDeId(id);
        const nombreConocido = nombresPorId.get(id);
        if (tiposConocidos.length && nombreConocido) {
          return {
            id,
            nombre: nombreConocido,
            tipos: tiposConocidos,
            ataques: ataquesPara(tiposConocidos),
          };
        }
        const p = await obtenerPokemon(id);
        nombresPorId.set(id, p.nombre);
        return {
          id: p.id,
          nombre: p.nombre,
          tipos: p.tipos,
          ataques: ataquesPara(p.tipos),
        };
      }),
    );

    equipo = nuevos;
    renderEquipo();
    anunciarEquipo('Equipo aleatorio listo. Toca cualquier Pokémon si quieres personalizar sus ataques.');
  } catch {
    anunciarEquipo('No se pudo completar el equipo aleatorio. Revisa tu conexión.', true);
  } finally {
    botonAleatorio.disabled = false;
    botonAleatorio.textContent = textoOriginal;
  }
}

function sincronizarErrorNombre(mostrar) {
  const valor = inputNombre.value.trim();
  const valido = valor.length >= 1 && valor.length <= 16;
  const mostrarErrorEstado = mostrar && !valido;

  inputNombre.classList.toggle('campo-invalido', mostrarErrorEstado);
  inputNombre.setAttribute('aria-invalid', mostrarErrorEstado ? 'true' : 'false');
  inputNombre.setAttribute('aria-describedby', mostrarErrorEstado ? 'nombre-ayuda nombre-error' : 'nombre-ayuda');
  errorNombre.classList.toggle('visible', mostrarErrorEstado);
  return valido;
}

function configurarFormulario() {
  let editadoNombre = false;
  inputNombre.setAttribute('aria-invalid', 'false');

  inputNombre.addEventListener('input', () => {
    editadoNombre = true;
    if (inputNombre.value.trim().length > 0) sincronizarErrorNombre(false);
  });

  inputNombre.addEventListener('blur', () => {
    if (editadoNombre) sincronizarErrorNombre(true);
  });

  botonAleatorio.addEventListener('click', generarEquipoAleatorio);

  formEntrenador.addEventListener('submit', (evento) => {
    evento.preventDefault();
    editadoNombre = true;

    const nombreValido = sincronizarErrorNombre(true);
    if (!nombreValido) {
      inputNombre.focus();
      return;
    }

    if (equipo.length !== TAMANIO_EQUIPO) {
      const faltan = TAMANIO_EQUIPO - equipo.length;
      anunciarEquipo(
        `Te ${faltan === 1 ? 'falta' : 'faltan'} ${faltan} Pokémon para completar el equipo de ${TAMANIO_EQUIPO}.`,
        true,
      );
      if (!buscador.disabled) buscador.focus();
      else selector.querySelector('.card')?.focus();
      return;
    }

    for (const miembro of equipo) {
      if (!miembro.ataques?.length) {
        miembro.ataques = ataquesPara(miembro.tipos.length ? miembro.tipos : ['normal']);
      }
    }

    try {
      botonEntrar.disabled = true;
      guardarEntrenador({
        nombre: inputNombre.value.trim(),
        equipo: equipo.map((p) => p.id),
        ataquesPorSlot: equipo.map((p) => p.ataques.slice(0, MAX_ATAQUES)),
      });
      location.href = 'lobby.html';
    } catch (error) {
      botonEntrar.disabled = false;
      anunciarEquipo(error.message || 'No se pudo guardar el equipo.', true);
    }
  });
}

async function cargarTiposEnSegundoPlano() {
  for (const lote of LOTES_TIPOS) {
    await Promise.allSettled(lote.map((tipo) => cargarTipo(tipo, { priority: 'low' })));
    await cederAlNavegador();
  }
}

async function restaurarEntrenador() {
  const guardado = leerEntrenador();
  if (!guardado) {
    renderEquipo();
    return;
  }

  inputNombre.value = guardado.nombre;
  equipo = guardado.equipo.map((id, indice) => ({
    id,
    nombre: nombresPorId.get(id) ?? `#${id}`,
    tipos: tiposDeId(id),
    ataques: guardado.ataquesPorSlot?.[indice]?.length ? guardado.ataquesPorSlot[indice] : [],
  }));
  renderEquipo();

  // Hidratar detalles/ataques por defecto si faltaban en un guardado previo
  await Promise.allSettled(
    equipo.map(async (miembro) => {
      if (miembro.tipos.length && miembro.ataques.length) return;
      const p = await obtenerPokemon(miembro.id);
      nombresPorId.set(p.id, p.nombre);
      miembro.nombre = p.nombre;
      miembro.tipos = p.tipos;
      if (!miembro.ataques.length) miembro.ataques = ataquesPara(p.tipos);
    }),
  );
  renderEquipo();
}

async function iniciar() {
  configurarLightDismiss(dialogo);
  dialogo.addEventListener('close', () => {
    idModalActual = null;
  });

  renderFiltroTipos(filtros, seleccionarTipo, { textoTodos: 'Todos' });
  marcarTipoActivo(filtros, null);
  configurarFormulario();
  restaurarEntrenador();

  obtenerListaGen1({ priority: 'low' }).then(configurarBuscador).catch(() => {});

  await cargarPagina(1);
  cargarTiposEnSegundoPlano();
}

iniciar();
