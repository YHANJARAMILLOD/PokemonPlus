/**
 * utils/dom.js — Compartido (cualquiera puede agregar ayudas)
 */

/** Atajo de querySelector. */
export const $ = (selector, raiz = document) => raiz.querySelector(selector);

/** Crea un elemento con clase y texto en una línea. */
export function el(etiqueta, clase = '', texto = '') {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto) nodo.textContent = texto;
  return nodo;
}

/** Mensaje de carga / error dentro de un contenedor. */
export function mostrarMensaje(contenedor, texto) {
  contenedor.replaceChildren(el('p', 'mensaje', texto));
}

/** "bulbasaur" → "Bulbasaur" */
export const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
