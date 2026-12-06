/**
 * components/card.js — Dueño: Yhank (Samu lo reutiliza en equipo.html)
 * Tarjeta creada con el DOM: imagen, nombre, número, tipos y año (requisito de la tarea).
 * El color de la tarjeta es el de su tipo principal (clases .tipo-* en css/base.css).
 */
import { artwork } from '../api/sprites.js';
import { ANIO_POR_GENERACION } from '../api/pokeapi.js';
import { crearChipTipo } from './typeFilter.js';
import { el, nombreBonito, numeroPokedex } from '../utils/dom.js';

/**
 * @param {{id:number, nombre:string, tipos?:string[], anio?:number}} pokemon
 * @param {{ href?: string, alHacerClic?: (pokemon) => void, prioridad?: 'alta'|'visible'|'diferida' }} opciones
 *        Por defecto el enlace es "?id=25". Con alHacerClic se usa eso en vez de navegar
 *        (Ctrl/Cmd + clic sigue abriendo el enlace en otra pestaña).
 * @returns {HTMLAnchorElement}
 */
export function crearTarjeta(pokemon, opciones = {}) {
  const { href = `?id=${pokemon.id}`, alHacerClic, prioridad = 'diferida' } = opciones;
  const tipos = pokemon.tipos ?? [];
  const anio = pokemon.anio ?? ANIO_POR_GENERACION['generation-i'];
  const claseTipo = tipos.length ? `tipo-${tipos[0]}` : 'tipo-pendiente';

  const tarjeta = el('a', `card ${claseTipo}`);
  tarjeta.href = href;
  tarjeta.dataset.pokemonId = String(pokemon.id);
  tarjeta.dataset.tipos = tipos.join(',');

  const marca = el('span', 'card-marca', String(pokemon.id).padStart(3, '0'));
  marca.setAttribute('aria-hidden', 'true');

  const imagen = el('img', 'card-imagen');
  imagen.alt = '';
  imagen.width = 240;
  imagen.height = 240;
  imagen.decoding = 'async';
  if (prioridad === 'alta') {
    imagen.loading = 'eager';
    imagen.fetchPriority = 'high';
  } else if (prioridad === 'visible') {
    imagen.loading = 'eager';
  } else {
    imagen.loading = 'lazy';
  }
  imagen.src = artwork(pokemon.id);
  if (!imagen.complete) {
    imagen.classList.add('cargando');
    const revelar = () => imagen.classList.remove('cargando');
    imagen.addEventListener('load', revelar, { once: true });
    imagen.addEventListener('error', revelar, { once: true });
  }

  const nombre = el('h3', 'card-nombre', nombreBonito(pokemon.nombre));
  const numero = el('span', 'card-numero', numeroPokedex(pokemon.id));

  const chips = el('span', 'card-tipos');
  chips.append(...tipos.map(crearChipTipo));

  const anioTexto = el('span', 'card-anio', String(anio));
  anioTexto.title = 'Año de su primera aparición';

  const pie = el('span', 'card-pie');
  pie.append(chips, anioTexto);

  tarjeta.append(marca, imagen, numero, nombre, pie);

  if (alHacerClic) {
    tarjeta.addEventListener('click', (evento) => {
      if (evento.metaKey || evento.ctrlKey || evento.shiftKey) return;
      evento.preventDefault();
      alHacerClic(pokemon);
    });
  }
  return tarjeta;
}

/** Actualiza el color de fondo y los chips de tipo de una tarjeta ya montada. */
export function actualizarTiposTarjeta(tarjeta, tipos) {
  if (!tipos?.length) return;
  const clave = tipos.join(',');
  if (tarjeta.dataset.tipos === clave) return;

  for (const clase of [...tarjeta.classList]) {
    if (clase.startsWith('tipo-')) tarjeta.classList.remove(clase);
  }
  tarjeta.classList.add(`tipo-${tipos[0]}`);
  tarjeta.dataset.tipos = clave;
  tarjeta.querySelector('.card-tipos')?.replaceChildren(...tipos.map(crearChipTipo));
}
