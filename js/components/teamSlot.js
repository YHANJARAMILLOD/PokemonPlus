/**
 * components/teamSlot.js — Dueño: Samu
 * Casilla del equipo (6 en total): vacía o con el mini sprite, resumen de ataques y botones para editar/quitar.
 */
import { mini } from '../api/sprites.js';
import { el, nombreBonito } from '../utils/dom.js';

/**
 * @param {{id:number, nombre:string, tipos?:string[], ataques?:{nombre:string}[]} | null} pokemon
 * @param {{ indice?: number, alEditar?: (pokemon, indice:number) => void, alQuitar?: (pokemon, indice:number) => void } | (() => void)} opcionesOAlQuitar
 * @returns {HTMLElement}
 */
export function crearCasilla(pokemon, opcionesOAlQuitar = {}) {
  const { indice = 0, alEditar, alQuitar } =
    typeof opcionesOAlQuitar === 'function' ? { alQuitar: opcionesOAlQuitar } : (opcionesOAlQuitar ?? {});

  if (!pokemon) {
    const casilla = el('div', 'casilla casilla-vacia');
    casilla.append(el('span', 'casilla-indice', `#${indice + 1}`), el('span', 'casilla-vacio-texto', 'Vacío'));
    return casilla;
  }

  const tipos = pokemon.tipos ?? [];
  const ataques = pokemon.ataques ?? [];
  const nombre = nombreBonito(pokemon.nombre ?? `#${pokemon.id}`);

  const casilla = el('div', `casilla casilla-llena tipo-${tipos[0] ?? 'pendiente'}`);

  const cuerpo = el('button', 'casilla-cuerpo');
  cuerpo.type = 'button';
  cuerpo.setAttribute('aria-label', `Editar a ${nombre}, ${ataques.length} de 4 ataques`);
  if (ataques.length) cuerpo.title = ataques.map((a) => a.nombre).join(' · ');

  const imagen = el('img');
  imagen.src = mini(pokemon.id);
  imagen.alt = '';
  imagen.width = 56;
  imagen.height = 56;
  imagen.decoding = 'async';

  cuerpo.append(
    imagen,
    el('span', 'casilla-nombre', nombre),
    el('span', 'casilla-ataques', `${ataques.length}/4 ataques`),
  );
  cuerpo.addEventListener('click', () => alEditar?.(pokemon, indice));

  const quitar = el('button', 'casilla-quitar', '×');
  quitar.type = 'button';
  quitar.setAttribute('aria-label', `Quitar a ${nombre}`);
  quitar.addEventListener('click', () => alQuitar?.(pokemon, indice));

  casilla.append(cuerpo, quitar);
  return casilla;
}
