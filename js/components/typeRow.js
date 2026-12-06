/**
 * components/typeRow.js — Dueño: Yhank
 * Una fila del catálogo (todos o un tipo) con su título, su conteo, sus tarjetas
 * y su propia paginación. No sabe de dónde salen los datos: recibe obtenerPagina().
 */
import { crearTarjeta, actualizarTiposTarjeta } from './card.js';
import { renderPaginacion } from './pagination.js';
import { precargarArtworks } from '../api/sprites.js';
import { el, mostrarError } from '../utils/dom.js';

const controlesPorFila = new WeakMap();
let observadorFilas = null;

function obtenerObservador() {
  if (!observadorFilas && typeof IntersectionObserver !== 'undefined') {
    observadorFilas = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) cargarFila(entrada.target);
        }
      },
      { rootMargin: '250px 0px' },
    );
  }
  return observadorFilas;
}

function agendarEnInactivo(fn) {
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(fn, { timeout: 1500 });
  } else {
    setTimeout(fn, 250);
  }
}

function esperarImagenes(contenedor) {
  const imagenes = Array.from(contenedor.querySelectorAll('img'));
  return Promise.allSettled(
    imagenes.map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise((resolver) => {
            img.addEventListener('load', resolver, { once: true });
            img.addEventListener('error', resolver, { once: true });
          }),
    ),
  );
}

/**
 * @param {{
 *   id: string,                 id del <section>, p. ej. "fila-fire"
 *   tipo?: string,              tipo de la fila (da el color del título)
 *   titulo: string,
 *   subtitulo?: string,
 *   obtenerPagina: (pagina:number, opciones?:object) => Promise<{resultados:object[], pagina:number, totalPaginas:number}>,
 *   alAbrir?: (pokemon) => void,
 *   diferir?: boolean,          si true, espera a acercarse al viewport o a cargarFila()
 *   prioritaria?: boolean,      si true, prioriza los primeros sprites de la página 1
 *   precargar?: boolean,        si true, precarga la siguiente página en idle y al pasar el cursor
 *   esqueletos?: number
 * }} opciones
 * @returns {HTMLElement}
 */
export function crearFila({
  id,
  tipo,
  titulo,
  subtitulo = '',
  obtenerPagina,
  alAbrir,
  diferir = false,
  prioritaria = false,
  precargar = true,
  esqueletos = 6,
}) {
  const seccion = el('section', tipo ? `fila tipo-${tipo}` : 'fila fila-todos');
  seccion.id = id;
  seccion.setAttribute('aria-labelledby', `${id}-titulo`);

  const cabeza = el('header', 'fila-cabeza');
  const titular = el('h2', 'fila-titulo', titulo);
  titular.id = `${id}-titulo`;
  const conteo = el('p', 'fila-conteo', subtitulo);
  const nav = el('nav');
  cabeza.append(titular, conteo, nav);

  const cartas = el('div', 'fila-cartas');
  seccion.append(cabeza, cartas);

  let ultimoPedido = 0;
  let iniciada = false;
  let paginaActual = 1;
  let totalPaginasActual = 1;
  const paginasPrecargadas = new Set();

  function mostrarEsqueletos() {
    const nodos = Array.from({ length: esqueletos }, () => {
      const caja = el('div', 'card-esqueleto');
      caja.setAttribute('aria-hidden', 'true');
      return caja;
    });
    cartas.replaceChildren(...nodos);
  }

  async function precargarPagina(destino) {
    if (!precargar || destino < 1 || destino > totalPaginasActual) return;
    if (destino === paginaActual || paginasPrecargadas.has(destino)) return;
    paginasPrecargadas.add(destino);
    try {
      const respuesta = await obtenerPagina(destino, { priority: 'low' });
      precargarArtworks(respuesta.resultados.map((p) => p.id));
    } catch {
      paginasPrecargadas.delete(destino);
    }
  }

  async function irA(pagina) {
    iniciada = true;
    const pedido = ++ultimoPedido;
    // Si el foco estaba en la paginación, lo devolvemos al mismo botón al volver a pintarla
    const enfocado = nav.contains(document.activeElement)
      ? document.activeElement.getAttribute('aria-label')
      : null;

    seccion.setAttribute('aria-busy', 'true');
    if (!cartas.querySelector('.card, .card-esqueleto')) mostrarEsqueletos();

    try {
      const { resultados, pagina: actual, totalPaginas } = await obtenerPagina(pagina);
      if (pedido !== ultimoPedido) return;

      paginaActual = actual;
      totalPaginasActual = totalPaginas;
      paginasPrecargadas.add(actual);

      const esCargaInicialPrioritaria = prioritaria && actual === 1;
      cartas.replaceChildren(
        ...resultados.map((p, indice) =>
          crearTarjeta(p, {
            alHacerClic: alAbrir,
            prioridad: esCargaInicialPrioritaria ? (indice < 2 ? 'alta' : 'visible') : 'diferida',
          }),
        ),
      );

      renderPaginacion(nav, {
        paginaActual: actual,
        totalPaginas,
        alCambiar: irA,
        etiqueta: `Páginas de ${titulo}`,
        alPrevisualizar: precargar ? precargarPagina : undefined,
      });

      if (enfocado) {
        const mismo = nav.querySelector(`button[aria-label="${enfocado}"]:not(:disabled)`);
        (mismo ?? nav.querySelector('[aria-current="page"]'))?.focus();
      }

      if (precargar && actual < totalPaginas) {
        await esperarImagenes(cartas);
        if (pedido === ultimoPedido) {
          agendarEnInactivo(() => precargarPagina(actual + 1));
        }
      }
    } catch {
      if (pedido !== ultimoPedido) return;
      mostrarError(cartas, 'No se pudo cargar esta fila desde PokeAPI. Revisa tu conexión.', () => irA(pagina));
    } finally {
      if (pedido === ultimoPedido) seccion.removeAttribute('aria-busy');
    }
  }

  function cargarAhora() {
    if (iniciada) return;
    obtenerObservador()?.unobserve(seccion);
    irA(1);
  }

  controlesPorFila.set(seccion, {
    cargarAhora,
    actualizarSubtitulo: (texto) => {
      conteo.textContent = texto;
    },
    enriquecerTipos: (obtenerTiposPorId) => {
      for (const tarjeta of cartas.querySelectorAll('.card')) {
        actualizarTiposTarjeta(tarjeta, obtenerTiposPorId(Number(tarjeta.dataset.pokemonId)));
      }
    },
  });

  if (diferir) {
    mostrarEsqueletos();
    const obs = obtenerObservador();
    if (obs) obs.observe(seccion);
    else cargarAhora();
  } else {
    irA(1);
  }

  return seccion;
}

/** Fuerza la carga inmediata de una fila diferida (p. ej. al pulsar un chip en #tipos). */
export function cargarFila(seccion) {
  controlesPorFila.get(seccion)?.cargarAhora();
}

/** Actualiza el subtítulo/conteo de una fila sin recargar sus tarjetas. */
export function actualizarConteoFila(seccion, texto) {
  controlesPorFila.get(seccion)?.actualizarSubtitulo(texto);
}

/** Aplica colores y chips de tipo a las tarjetas ya montadas en la fila. */
export function enriquecerTiposFila(seccion, obtenerTiposPorId) {
  controlesPorFila.get(seccion)?.enriquecerTipos(obtenerTiposPorId);
}
