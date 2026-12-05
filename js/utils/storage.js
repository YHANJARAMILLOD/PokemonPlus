/**
 * utils/storage.js — Dueño: Samu
 * Guarda el entrenador en localStorage para pasarlo entre páginas.
 * Forma: { nombre: string, equipo: number[] }  (equipo = 6 ids de la Gen I)
 */

const CLAVE = 'pokemonplus:entrenador';

/** TODO (Samu): validar que el equipo tenga 6 ids entre 1 y 151. */
export function guardarEntrenador(entrenador) {
  localStorage.setItem(CLAVE, JSON.stringify(entrenador));
}

/** @returns {{nombre:string, equipo:number[]} | null} */
export function leerEntrenador() {
  const texto = localStorage.getItem(CLAVE);
  return texto ? JSON.parse(texto) : null;
}

export function borrarEntrenador() {
  localStorage.removeItem(CLAVE);
}
