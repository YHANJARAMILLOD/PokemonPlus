/**
 * utils/storage.js — Dueño: Samu
 * Guarda el entrenador en localStorage para pasarlo entre páginas.
 * Forma: { nombre: string, equipo: number[], ataquesPorSlot?: {nombre, tipo, poder}[][] }
 */

const CLAVE = 'pokemonplus:entrenador';
const TOTAL_GEN1 = 151;

export const TAMANIO_EQUIPO = 6;
export const MAX_ATAQUES = 4;

const esIdGen1 = (id) => Number.isInteger(id) && id >= 1 && id <= TOTAL_GEN1;

function normalizarAtaque(ataque) {
  if (!ataque || typeof ataque.nombre !== 'string' || typeof ataque.tipo !== 'string') return null;
  const nombre = ataque.nombre.trim();
  const tipo = ataque.tipo.trim();
  const poder = Number(ataque.poder);
  if (!nombre || !tipo || !Number.isFinite(poder) || poder <= 0) return null;
  return { nombre, tipo, poder };
}

/** Valida que el nombre sea válido, el equipo tenga 6 ids (1–151) y cada slot 1–4 ataques si se incluyen. */
export function guardarEntrenador(entrenador) {
  const nombre = typeof entrenador?.nombre === 'string' ? entrenador.nombre.trim() : '';
  if (nombre.length < 1 || nombre.length > 16) {
    throw new Error('El nombre de entrenador debe tener entre 1 y 16 caracteres.');
  }

  const equipo = entrenador?.equipo;
  if (!Array.isArray(equipo) || equipo.length !== TAMANIO_EQUIPO || !equipo.every(esIdGen1)) {
    throw new Error(`El equipo debe tener exactamente ${TAMANIO_EQUIPO} Pokémon válidos de Gen I.`);
  }

  let ataquesPorSlot;
  if (entrenador?.ataquesPorSlot !== undefined) {
    if (!Array.isArray(entrenador.ataquesPorSlot) || entrenador.ataquesPorSlot.length !== TAMANIO_EQUIPO) {
      throw new Error(`Los ataques deben corresponder a los ${TAMANIO_EQUIPO} espacios del equipo.`);
    }
    ataquesPorSlot = entrenador.ataquesPorSlot.map((lista, indice) => {
      if (!Array.isArray(lista)) {
        throw new Error(`Faltan los ataques del Pokémon #${indice + 1}.`);
      }
      const normalizados = lista.map(normalizarAtaque).filter(Boolean);
      if (normalizados.length < 1 || normalizados.length > MAX_ATAQUES || normalizados.length !== lista.length) {
        throw new Error(`Cada Pokémon debe tener entre 1 y ${MAX_ATAQUES} ataques válidos.`);
      }
      return normalizados;
    });
  }

  const datos = ataquesPorSlot ? { nombre, equipo, ataquesPorSlot } : { nombre, equipo };
  localStorage.setItem(CLAVE, JSON.stringify(datos));
}

/** @returns {{nombre:string, equipo:number[], ataquesPorSlot?:{nombre:string, tipo:string, poder:number}[][]} | null} */
export function leerEntrenador() {
  try {
    const texto = localStorage.getItem(CLAVE);
    if (!texto) return null;
    const datos = JSON.parse(texto);
    if (typeof datos?.nombre !== 'string') return null;
    const nombre = datos.nombre.trim();
    if (!nombre || nombre.length > 16) return null;
    if (!Array.isArray(datos.equipo) || !datos.equipo.length || datos.equipo.length > TAMANIO_EQUIPO) return null;
    if (!datos.equipo.every(esIdGen1)) return null;

    if (Array.isArray(datos.ataquesPorSlot) && datos.ataquesPorSlot.length === datos.equipo.length) {
      const ataquesPorSlot = datos.ataquesPorSlot.map((lista) =>
        Array.isArray(lista) ? lista.map(normalizarAtaque).filter(Boolean).slice(0, MAX_ATAQUES) : [],
      );
      return { nombre, equipo: datos.equipo, ataquesPorSlot };
    }
    return { nombre, equipo: datos.equipo };
  } catch {
    return null;
  }
}

export function borrarEntrenador() {
  localStorage.removeItem(CLAVE);
}
