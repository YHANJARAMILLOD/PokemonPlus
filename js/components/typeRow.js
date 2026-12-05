/**
 * components/typeRow.js — Dueño: Yhank
 * Una fila del catálogo (todos o un tipo) con su título, su conteo, sus tarjetas
 * y su propia paginación. No sabe de dónde salen los datos: recibe obtenerPagina().
 */
import { crearTarjeta } from './card.js';
import { renderPaginacion } from './pagination.js';
import { el, mostrarMensaje, mostrarError } from '../utils/dom.js';

/**
 * @param {{
 *   id: string,                 id del <section>, p. ej. "fila-fire"
 *   tipo?: string,              tipo de la fila (da el color del título)
 *   titulo: string,
 *   subtitulo?: string,
 *   obtenerPagina: (pagina:number) => Promise<{resultados:object[], pagina:number, totalPaginas:number}>,
 *   alAbrir?: (pokemon) => void
 * }} opciones
 * @returns {HTMLElement}
 */
export function crearFila({ id, tipo, titulo, subtitulo = '', obtenerPagina, alAbrir }) {
  const seccion = el('section', tipo ? `fila tipo-${tipo}` : 'fila fila-todos');
  seccion.id = id;
  seccion.setAttribute('aria-labelledby', `${id}-titulo`);

  const cabeza = el('header', 'fila-cabeza');
  const titular = el('h2', 'fila-titulo', titulo);
  titular.id = `${id}-titulo`;
  const nav = el('nav');
  cabeza.append(titular, el('p', 'fila-conteo', subtitulo), nav);

  const cartas = el('div', 'fila-cartas');
  seccion.append(cabeza, cartas);

  let ultimoPedido = 0;

  async function irA(pagina) {
    const pedido = ++ultimoPedido;
    // Si el foco estaba en la paginación, lo devolvemos al mismo botón al volver a pintarla
    const enfocado = nav.contains(document.activeElement)
      ? document.activeElement.getAttribute('aria-label')
      : null;

    seccion.setAttribute('aria-busy', 'true');
    if (!cartas.querySelector('.card')) mostrarMensaje(cartas, 'Cargando…');

    try {
      const { resultados, pagina: actual, totalPaginas } = await obtenerPagina(pagina);
      if (pedido !== ultimoPedido) return;
      cartas.replaceChildren(...resultados.map((p) => crearTarjeta(p, { alHacerClic: alAbrir })));
      renderPaginacion(nav, { paginaActual: actual, totalPaginas, alCambiar: irA, etiqueta: `Páginas de ${titulo}` });
      if (enfocado) {
        const mismo = nav.querySelector(`button[aria-label="${enfocado}"]:not(:disabled)`);
        (mismo ?? nav.querySelector('[aria-current="page"]'))?.focus();
      }
    } catch {
      if (pedido !== ultimoPedido) return;
      mostrarError(cartas, 'No se pudo cargar esta fila desde PokeAPI. Revisa tu conexión.', () => irA(pagina));
    } finally {
      if (pedido === ultimoPedido) seccion.removeAttribute('aria-busy');
    }
  }

  irA(1);
  return seccion;
}
