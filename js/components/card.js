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
 * @param {{ href?: string, alHacerClic?: (pokemon) => void }} opciones
 *        Por defecto el enlace es "?id=25". Con alHacerClic se usa eso en vez de navegar
 *        (Ctrl/Cmd + clic sigue abriendo el enlace en otra pestaña).
 * @returns {HTMLAnchorElement}
 */
export function crearTarjeta(pokemon, opciones = {}) {
  const { href = `?id=${pokemon.id}`, alHacerClic } = opciones;
  const tipos = pokemon.tipos ?? [];
  const anio = pokemon.anio ?? ANIO_POR_GENERACION['generation-i'];

  const tarjeta = el('a', `card tipo-${tipos[0] ?? 'normal'}`);
  tarjeta.href = href;

  const marca = el('span', 'card-marca', String(pokemon.id).padStart(3, '0'));
  marca.setAttribute('aria-hidden', 'true');

  const imagen = el('img', 'card-imagen');
  imagen.src = artwork(pokemon.id);
  imagen.alt = '';
  imagen.width = 240;
  imagen.height = 240;
  imagen.loading = 'lazy';
  imagen.decoding = 'async';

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
