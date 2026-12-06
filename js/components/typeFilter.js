/**
 * components/typeFilter.js — Dueño: Yhank (Samu puede reutilizarlo en equipo.html)
 * Botones de tipo. En el catálogo llevan a la fila de cada tipo.
 *
 * Son los tipos ACTUALES de PokeAPI: en la Gen I original no existían Hada ni Acero,
 * pero hoy Clefairy es Hada y Magnemite es Eléctrico/Acero, y la API los devuelve así.
 */

/** Nombre en la API → texto en pantalla, en el orden clásico de la Pokédex. */
export const TIPOS_GEN1 = {
  normal: 'Normal', fire: 'Fuego', water: 'Agua', grass: 'Planta', electric: 'Eléctrico',
  ice: 'Hielo', fighting: 'Lucha', poison: 'Veneno', ground: 'Tierra', flying: 'Volador',
  psychic: 'Psíquico', bug: 'Bicho', rock: 'Roca', ghost: 'Fantasma', dragon: 'Dragón',
  fairy: 'Hada', steel: 'Acero',
};

/** "fire" → "Fuego" */
export const nombreTipo = (tipo) => TIPOS_GEN1[tipo] ?? (tipo === 'dark' ? 'Siniestro' : tipo);

/** Etiqueta pequeña de tipo con su color. */
export function crearChipTipo(tipo) {
  const chip = document.createElement('span');
  chip.className = `chip tipo-${tipo}`;
  chip.textContent = nombreTipo(tipo);
  return chip;
}

/**
 * @param {HTMLElement} contenedor
 * @param {(tipo: string|null) => void} alElegir  null = todos
 * @param {{ conteos?: Record<string, number>, tipos?: string[], textoTodos?: string }} opciones
 */
export function renderFiltroTipos(contenedor, alElegir, opciones = {}) {
  const { conteos = {}, tipos = Object.keys(TIPOS_GEN1), textoTodos = 'Todos' } = opciones;
  const botones = [];

  const crearBoton = (tipo, texto) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = tipo ? `chip chip-boton tipo-${tipo}` : 'chip chip-boton chip-todos';
    boton.dataset.tipo = tipo ?? '';
    boton.textContent = texto;
    if (tipo && conteos[tipo] !== undefined) {
      const cantidad = document.createElement('span');
      cantidad.className = 'chip-cantidad';
      cantidad.textContent = conteos[tipo];
      boton.append(cantidad);
    }
    boton.addEventListener('click', () => alElegir(tipo));
    botones.push(boton);
    return boton;
  };

  contenedor.replaceChildren(
    crearBoton(null, textoTodos),
    ...tipos.filter((t) => conteos[t] !== 0).map((t) => crearBoton(t, nombreTipo(t))),
  );
  return botones;
}

/** Actualiza el conteo de un botón de tipo ya renderizado en la barra. */
export function actualizarConteoTipo(contenedor, tipo, cantidad) {
  const boton = contenedor.querySelector(`button[data-tipo="${tipo}"]`);
  if (!boton) return;
  if (cantidad === 0) {
    boton.hidden = true;
    return;
  }
  boton.hidden = false;
  let badge = boton.querySelector('.chip-cantidad');
  if (!badge) {
    badge = document.createElement('span');
    badge.className = 'chip-cantidad';
    boton.append(badge);
  }
  badge.textContent = String(cantidad);
}

/** Marca el botón de tipo activo en la barra de filtros con aria-pressed. */
export function marcarTipoActivo(contenedor, tipoActivo) {
  for (const boton of contenedor.querySelectorAll('button[data-tipo]')) {
    const activo = boton.dataset.tipo === (tipoActivo ?? '');
    boton.setAttribute('aria-pressed', String(activo));
  }
}
