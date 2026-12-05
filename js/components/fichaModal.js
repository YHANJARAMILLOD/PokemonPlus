/**
 * components/fichaModal.js — Dueño: Yhank
 * Ventana (<dialog>) con la ficha del Pokémon sobre el catálogo.
 * Deja el enlace en la URL (?id=25) para poder compartirlo; ← y → pasan al anterior/siguiente.
 */
import { obtenerPokemon, obtenerEspecie, TOTAL_GEN1 } from '../api/pokeapi.js';
import { crearFicha, detenerGrito } from './pokemonDetail.js';
import { el, mostrarMensaje, mostrarError, numeroPokedex } from '../utils/dom.js';

/**
 * @param {HTMLDialogElement} dialogo
 * @returns {{ abrir: (id:number) => Promise<void>, cerrar: () => void }}
 */
export function crearModalFicha(dialogo) {
  dialogo.classList.add('ficha-dialogo');
  dialogo.setAttribute('aria-labelledby', 'ficha-nombre');

  const boton = (clase, texto) => {
    const b = el('button', clase, texto);
    b.type = 'button';
    return b;
  };
  const anterior = boton('boton', '');
  const siguiente = boton('boton', '');
  const cerrar = boton('boton boton-cerrar', 'Cerrar');
  const navegacion = el('div', 'ficha-navegacion');
  navegacion.append(anterior, siguiente);
  const barra = el('div', 'ficha-barra');
  barra.append(navegacion, cerrar);
  const contenido = el('div', 'ficha-contenido');
  dialogo.replaceChildren(barra, contenido);

  let idActual = null;

  async function abrir(idPedido) {
    const id = Math.min(Math.max(1, Math.trunc(idPedido) || 1), TOTAL_GEN1);
    idActual = id;
    detenerGrito();

    anterior.textContent = `‹ ${numeroPokedex(Math.max(1, id - 1))}`;
    anterior.setAttribute('aria-label', 'Pokémon anterior');
    anterior.disabled = id <= 1;
    siguiente.textContent = `${numeroPokedex(Math.min(TOTAL_GEN1, id + 1))} ›`;
    siguiente.setAttribute('aria-label', 'Pokémon siguiente');
    siguiente.disabled = id >= TOTAL_GEN1;

    if (!dialogo.open) dialogo.showModal();
    history.replaceState(null, '', `?id=${id}`);
    contenido.setAttribute('aria-busy', 'true');
    if (!contenido.querySelector('.ficha')) mostrarMensaje(contenido, 'Cargando ficha…');

    try {
      const [pokemon, especie] = await Promise.all([obtenerPokemon(id), obtenerEspecie(id)]);
      if (id !== idActual) return;
      contenido.replaceChildren(crearFicha(pokemon, especie));
      contenido.scrollTop = 0;
    } catch {
      if (id !== idActual) return;
      mostrarError(contenido, 'No se pudo cargar la ficha desde PokeAPI. Revisa tu conexión.', () => abrir(id));
    } finally {
      if (id === idActual) contenido.removeAttribute('aria-busy');
    }
  }

  anterior.addEventListener('click', () => abrir(idActual - 1));
  siguiente.addEventListener('click', () => abrir(idActual + 1));
  cerrar.addEventListener('click', () => dialogo.close());

  // Clic fuera de la ventana (en el fondo oscuro) la cierra
  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });

  dialogo.addEventListener('keydown', (evento) => {
    if (evento.key === 'ArrowLeft' && idActual > 1) abrir(idActual - 1);
    if (evento.key === 'ArrowRight' && idActual < TOTAL_GEN1) abrir(idActual + 1);
  });

  dialogo.addEventListener('close', () => {
    detenerGrito();
    idActual = null;
    contenido.replaceChildren();
    history.replaceState(null, '', location.pathname);
  });

  return { abrir, cerrar: () => dialogo.close() };
}
