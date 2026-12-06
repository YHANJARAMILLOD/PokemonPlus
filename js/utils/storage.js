/**
 * utils/storage.js — Dueño: Samu
 * Guarda el entrenador en localStorage para pasarlo entre páginas.
 * Forma: { nombre: string, equipo: number[], ataquesPorSlot?: {nombre, tipo, poder}[][] }
 */

const CLAVE = 'pokemonplus:entrenador';
const CLAVE_ESTADISTICAS = 'pokemonplus:estadisticas';
const CLAVE_BATALLA = 'pokemonplus:batalla';
const TOTAL_GEN1 = 151;

export const TAMANIO_EQUIPO = 6;
export const MAX_ATAQUES = 4;
const MAX_HISTORIAL = 10;

const esIdGen1 = (id) => Number.isInteger(id) && id >= 1 && id <= TOTAL_GEN1;

function normalizarAtaque(ataque) {
  if (!ataque || typeof ataque.nombre !== 'string' || typeof ataque.tipo !== 'string') return null;
  const nombre = ataque.nombre.trim();
  const tipo = ataque.tipo.trim();
  const poder = Number(ataque.poder);
  if (!nombre || !tipo || !Number.isFinite(poder) || poder <= 0) return null;

  const r = Number(ataque.retroceso);
  const retroceso = Number.isFinite(r) && r > 0 && r <= 100 ? Math.round(r) : 0;
  const seDebilita = Boolean(ataque.seDebilita);
  const retrocesoSiFalla = Boolean(ataque.retrocesoSiFalla);

  return {
    nombre,
    tipo,
    poder,
    ...(retroceso > 0 ? { retroceso } : {}),
    ...(seDebilita ? { seDebilita: true } : {}),
    ...(retrocesoSiFalla ? { retrocesoSiFalla: true } : {}),
  };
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

function estadisticasVacias() {
  return {
    victorias: 0,
    derrotas: 0,
    racha: 0,
    mejorRacha: 0,
    porDificultad: {
      facil: { victorias: 0, derrotas: 0 },
      normal: { victorias: 0, derrotas: 0 },
      dificil: { victorias: 0, derrotas: 0 },
    },
    historial: [],
  };
}

const enteroNoNegativo = (valor) => (Number.isFinite(Number(valor)) && Number(valor) >= 0 ? Math.trunc(Number(valor)) : 0);

/** @returns {{ victorias:number, derrotas:number, racha:number, mejorRacha:number, porDificultad:Record<string,{victorias:number,derrotas:number}>, historial:object[] }} */
export function leerEstadisticas() {
  const base = estadisticasVacias();
  try {
    const texto = localStorage.getItem(CLAVE_ESTADISTICAS);
    if (!texto) return base;
    const datos = JSON.parse(texto);
    if (!datos || typeof datos !== 'object') return base;

    base.victorias = enteroNoNegativo(datos.victorias);
    base.derrotas = enteroNoNegativo(datos.derrotas);
    base.racha = enteroNoNegativo(datos.racha);
    base.mejorRacha = Math.max(base.racha, enteroNoNegativo(datos.mejorRacha));

    for (const dif of ['facil', 'normal', 'dificil']) {
      const entrada = datos.porDificultad?.[dif];
      if (entrada && typeof entrada === 'object') {
        base.porDificultad[dif] = {
          victorias: enteroNoNegativo(entrada.victorias),
          derrotas: enteroNoNegativo(entrada.derrotas),
        };
      }
    }

    if (Array.isArray(datos.historial)) {
      base.historial = datos.historial
        .filter((item) => item && typeof item === 'object')
        .slice(0, MAX_HISTORIAL)
        .map((item) => ({
          fecha: enteroNoNegativo(item.fecha),
          dificultad: ['facil', 'normal', 'dificil'].includes(item.dificultad) ? item.dificultad : 'normal',
          gane: Boolean(item.gane),
          turnos: enteroNoNegativo(item.turnos),
          sobrevivientes: enteroNoNegativo(item.sobrevivientes),
          rival: typeof item.rival === 'string' ? item.rival : '',
        }));
    }
    return base;
  } catch {
    return estadisticasVacias();
  }
}

export function registrarResultadoOffline({ dificultad = 'normal', gane = false, turnos = 0, sobrevivientes = 0, rival = '' }) {
  const stats = leerEstadisticas();
  const clave = ['facil', 'normal', 'dificil'].includes(dificultad) ? dificultad : 'normal';
  const gano = Boolean(gane);

  if (gano) {
    stats.victorias += 1;
    stats.racha += 1;
    stats.mejorRacha = Math.max(stats.mejorRacha, stats.racha);
    stats.porDificultad[clave].victorias += 1;
  } else {
    stats.derrotas += 1;
    stats.racha = 0;
    stats.porDificultad[clave].derrotas += 1;
  }

  stats.historial.unshift({
    fecha: Date.now(),
    dificultad: clave,
    gane: gano,
    turnos: enteroNoNegativo(turnos),
    sobrevivientes: enteroNoNegativo(sobrevivientes),
    rival: String(rival || ''),
  });
  stats.historial = stats.historial.slice(0, MAX_HISTORIAL);

  localStorage.setItem(CLAVE_ESTADISTICAS, JSON.stringify(stats));
  return stats;
}

export function borrarEstadisticas() {
  localStorage.removeItem(CLAVE_ESTADISTICAS);
}

export function guardarConfigBatalla(config) {
  try {
    sessionStorage.setItem(
      CLAVE_BATALLA,
      JSON.stringify({
        modo: config?.modo === 'online' ? 'online' : 'cpu',
        dificultad: typeof config?.dificultad === 'string' ? config.dificultad : 'normal',
        rival: typeof config?.rival === 'string' ? config.rival : '',
        sala: typeof config?.sala === 'string' ? config.sala : null,
      }),
    );
  } catch {
    // sessionStorage puede no estar disponible en contextos restringidos
  }
}

export function leerConfigBatalla() {
  try {
    const texto = sessionStorage.getItem(CLAVE_BATALLA);
    if (!texto) return null;
    const datos = JSON.parse(texto);
    if (!datos || typeof datos !== 'object') return null;
    return {
      modo: datos.modo === 'online' ? 'online' : 'cpu',
      dificultad: typeof datos.dificultad === 'string' ? datos.dificultad : 'normal',
      rival: typeof datos.rival === 'string' ? datos.rival : '',
      sala: typeof datos.sala === 'string' ? datos.sala : null,
    };
  } catch {
    return null;
  }
}
