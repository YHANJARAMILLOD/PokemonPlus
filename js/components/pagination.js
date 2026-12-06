/**
 * components/pagination.js — Dueño: Yhank (Samu lo reutiliza en equipo.html)
 * Paginación reutilizable: ‹ 1 2 3 … 26 › con la página activa resaltada.
 */

/** Números a mostrar, con "…" cuando hay muchos: 1 … 4 5 6 … 26 */
function paginasVisibles(actual, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const numeros = [...new Set([1, 2, actual - 1, actual, actual + 1, total - 1, total])]
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);
  const conPuntos = [];
  numeros.forEach((n, i) => {
    if (i > 0 && n - numeros[i - 1] > 1) conPuntos.push('…');
    conPuntos.push(n);
  });
  return conPuntos;
}

/**
 * @param {HTMLElement} contenedor  un <nav>
 * @param {{ paginaActual:number, totalPaginas:number, alCambiar:(pagina:number) => void, etiqueta?:string, alPrevisualizar?:(pagina:number) => void }} opciones
 */
export function renderPaginacion(
  contenedor,
  { paginaActual, totalPaginas, alCambiar, etiqueta = 'Páginas', alPrevisualizar },
) {
  contenedor.replaceChildren();
  contenedor.classList.add('paginacion');
  contenedor.setAttribute('aria-label', etiqueta);
  if (totalPaginas <= 1) return;

  const boton = (texto, pagina, { actual = false, etiquetaAria } = {}) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = texto;
    b.setAttribute('aria-label', etiquetaAria ?? `Página ${pagina}`);
    if (actual) b.setAttribute('aria-current', 'page');
    b.disabled = pagina < 1 || pagina > totalPaginas;
    if (alPrevisualizar && !b.disabled && !actual) {
      const disparar = () => alPrevisualizar(pagina);
      b.addEventListener('pointerenter', disparar, { once: true });
      b.addEventListener('focusin', disparar, { once: true });
    }
    b.addEventListener('click', () => {
      if (!actual) alCambiar(pagina);
    });
    return b;
  };

  contenedor.append(boton('‹', paginaActual - 1, { etiquetaAria: 'Página anterior' }));
  for (const n of paginasVisibles(paginaActual, totalPaginas)) {
    if (n === '…') {
      const puntos = document.createElement('span');
      puntos.className = 'puntos';
      puntos.textContent = '…';
      puntos.setAttribute('aria-hidden', 'true');
      contenedor.append(puntos);
    } else {
      contenedor.append(boton(String(n), n, { actual: n === paginaActual }));
    }
  }
  contenedor.append(boton('›', paginaActual + 1, { etiquetaAria: 'Página siguiente' }));
}

/** Pagina una lista que ya está en memoria (filas por tipo, resultados del buscador). */
export function paginar(lista, pagina, porPagina) {
  const totalPaginas = Math.max(1, Math.ceil(lista.length / porPagina));
  const actual = Math.min(Math.max(1, pagina), totalPaginas);
  const inicio = (actual - 1) * porPagina;
  return { resultados: lista.slice(inicio, inicio + porPagina), pagina: actual, totalPaginas };
}
