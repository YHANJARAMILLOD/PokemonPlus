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

/** Mensaje de error con botón para volver a intentar. */
export function mostrarError(contenedor, texto, reintentar) {
  const caja = el('div', 'mensaje mensaje-error');
  caja.append(el('p', '', texto));
  if (reintentar) {
    const boton = el('button', 'boton', 'Intentar de nuevo');
    boton.type = 'button';
    boton.addEventListener('click', reintentar);
    caja.append(boton);
  }
  contenedor.replaceChildren(caja);
}

/** "bulbasaur" → "Bulbasaur" */
export const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

/** Nombres de la API que no se escriben igual que en los juegos. */
const NOMBRES_ESPECIALES = {
  'nidoran-f': 'Nidoran ♀',
  'nidoran-m': 'Nidoran ♂',
  'mr-mime': 'Mr. Mime',
  farfetchd: "Farfetch'd",
};

/** "mr-mime" → "Mr. Mime" */
export const nombreBonito = (nombre) => NOMBRES_ESPECIALES[nombre] ?? capitalizar(nombre);

/** 25 → "#025" */
export const numeroPokedex = (id) => `#${String(id).padStart(3, '0')}`;

/** Minúsculas y sin tildes, para comparar búsquedas. */
export const normalizar = (texto) =>
  texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/** true si la persona pidió menos animaciones en su sistema. */
export const prefiereMenosMovimiento = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
