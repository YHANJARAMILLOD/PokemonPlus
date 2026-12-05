/**
 * api/sprites.js — Dueño: Yhank (Samu lo usa en el equipo y el online)
 * Imágenes del repositorio https://github.com/PokeAPI/sprites (ver https://pokeapi.co/docs/v2#sprites).
 */

const BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

/** Ilustración oficial, para las tarjetas y la ficha. */
export const artwork = (id) => `${BASE}/other/official-artwork/${id}.png`;

/** Ilustración oficial con los colores alternativos (shiny). */
export const artworkShiny = (id) => `${BASE}/other/official-artwork/shiny/${id}.png`;

/** GIF animado de frente (rival en la batalla). */
export const gifFrente = (id) => `${BASE}/other/showdown/${id}.gif`;

/** GIF animado de espaldas (Pokémon propio en la batalla). */
export const gifEspalda = (id) => `${BASE}/other/showdown/back/${id}.gif`;

/** Sprite pequeño clásico, para las casillas del equipo. */
export const mini = (id) => `${BASE}/${id}.png`;
