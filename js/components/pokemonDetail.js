/**
 * components/pokemonDetail.js — Dueño: Yhank
 * Contenido de la ficha de un Pokémon. Lo usan la ventana del catálogo (fichaModal.js)
 * y la página aparte pages/pokemon.html.
 */
import { crearChipTipo } from './typeFilter.js';
import { crearBarra, NOMBRES_STATS } from './statBar.js';
import { el, nombreBonito, numeroPokedex } from '../utils/dom.js';

let gritoActual = null;

/** Detiene el sonido si está sonando (al cerrar o cambiar de Pokémon). */
export function detenerGrito() {
  gritoActual?.pause();
  gritoActual = null;
}

const formato = (n, unidad) => `${n.toLocaleString('es-CO', { maximumFractionDigits: 1 })} ${unidad}`;

function crearBotonShiny(imagen, pokemon) {
  const boton = el('button', 'boton boton-claro', 'Versión shiny');
  boton.type = 'button';
  boton.setAttribute('aria-pressed', 'false');
  boton.addEventListener('click', () => {
    const shiny = boton.getAttribute('aria-pressed') !== 'true';
    boton.setAttribute('aria-pressed', String(shiny));
    imagen.src = shiny ? pokemon.arteShiny : pokemon.arte;
    imagen.alt = `Ilustración de ${nombreBonito(pokemon.nombre)}${shiny ? ' en su versión shiny' : ''}`;
  });
  return boton;
}

function crearBotonGrito(url, estado) {
  const boton = el('button', 'boton boton-claro', 'Escuchar grito');
  boton.type = 'button';
  boton.addEventListener('click', async () => {
    detenerGrito();
    gritoActual = new Audio(url);
    gritoActual.volume = 0.5;
    estado.textContent = '';
    try {
      await gritoActual.play();
    } catch {
      estado.textContent = 'Este navegador no pudo reproducir el sonido.';
    }
  });
  return boton;
}

/**
 * @param {object} pokemon  resultado de obtenerPokemon()
 * @param {{descripcion:string, categoria:string, anio:number|null}} especie  resultado de obtenerEspecie()
 * @returns {HTMLElement}
 */
export function crearFicha(pokemon, especie) {
  const nombre = nombreBonito(pokemon.nombre);
  const ficha = el('article', `ficha tipo-${pokemon.tipos[0]}`);

  // Columna de la ilustración, en el color del tipo
  const arte = el('div', 'ficha-arte');
  const marca = el('span', 'ficha-marca', String(pokemon.id).padStart(3, '0'));
  marca.setAttribute('aria-hidden', 'true');
  const imagen = el('img', 'ficha-imagen');
  imagen.src = pokemon.arte;
  imagen.alt = `Ilustración de ${nombre}`;
  imagen.width = 475;
  imagen.height = 475;
  imagen.decoding = 'async';
  imagen.fetchPriority = 'high';

  const acciones = el('div', 'ficha-acciones');
  const estado = el('p', 'ficha-estado');
  estado.setAttribute('aria-live', 'polite');
  if (pokemon.arteShiny) acciones.append(crearBotonShiny(imagen, pokemon));
  if (pokemon.grito) acciones.append(crearBotonGrito(pokemon.grito, estado));
  arte.append(marca, imagen, acciones, estado);

  // Columna de datos
  const info = el('div', 'ficha-info');
  const titulo = el('h2', 'ficha-nombre', nombre);
  titulo.id = 'ficha-nombre';
  const tipos = el('p', 'ficha-tipos');
  tipos.append(...pokemon.tipos.map(crearChipTipo));

  const datos = el('dl', 'ficha-datos');
  const dato = (etiqueta, valor) => {
    const grupo = el('div');
    grupo.append(el('dt', '', etiqueta), el('dd', '', valor));
    return grupo;
  };
  datos.append(
    dato('Altura', formato(pokemon.altura, 'm')),
    dato('Peso', formato(pokemon.peso, 'kg')),
    dato('Primera aparición', especie.anio ? String(especie.anio) : '—'),
  );

  const stats = el('div', 'ficha-stats');
  const total = Object.values(pokemon.stats).reduce((a, b) => a + b, 0);
  for (const [clave, etiqueta] of Object.entries(NOMBRES_STATS)) {
    stats.append(crearBarra(etiqueta, pokemon.stats[clave] ?? 0));
  }

  info.append(
    el('p', 'ficha-numero', numeroPokedex(pokemon.id)),
    titulo,
    el('p', 'ficha-categoria', especie.categoria),
    tipos,
    el('p', 'ficha-descripcion', especie.descripcion || 'Sin descripción en PokeAPI.'),
    datos,
    el('h3', 'ficha-subtitulo', `Estadísticas base (total ${total})`),
    stats,
  );

  ficha.append(arte, info);
  return ficha;
}
