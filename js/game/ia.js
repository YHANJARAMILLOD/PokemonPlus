/**
 * game/ia.js — Dueño: Yhank
 * Entrenador virtual con 3 dificultades. Su equipo: 6 Pokémon distintos al azar entre 1 y 151.
 */
import { TOTAL_GEN1 } from '../api/pokeapi.js';
import { danioEsperado } from './danio.js';
import { activo, vivos } from './motor.js';

export const DIFICULTADES = {
  facil: { nivel: 45, etiqueta: 'Fácil' },     // ataque al azar
  normal: { nivel: 50, etiqueta: 'Normal' },   // el mejor ataque el 70 % de las veces
  dificil: { nivel: 55, etiqueta: 'Difícil' }, // siempre el mejor y cambia antes de caer
};

/** 6 ids distintos al azar entre 1 y 151. */
export function equipoAleatorio(cantidad = 6, aleatorio = Math.random) {
  const ids = new Set();
  while (ids.size < cantidad) ids.add(1 + Math.floor(aleatorio() * TOTAL_GEN1));
  return [...ids];
}

/** Índice del ataque que más daño haría ahora. */
function indiceMejorAtaque(atacante, defensor) {
  let mejor = 0;
  atacante.ataques.forEach((ataque, i) => {
    if (danioEsperado(atacante, defensor, ataque) > danioEsperado(atacante, defensor, atacante.ataques[mejor])) mejor = i;
  });
  return mejor;
}

/**
 * Difícil: cambia solo si el rival lo deja fuera de combate de un golpe (y él no gana antes)
 * y tiene en la banca a alguien que aguanta al menos 2 golpes y pega más fuerte.
 */
function relevoSiPeligra(estado, lado, propio, rival, indiceMejor) {
  const golpeRival = Math.max(...rival.ataques.map((a) => danioEsperado(rival, propio, a)));
  const miGolpe = danioEsperado(propio, rival, propio.ataques[indiceMejor]);
  const golpeaPrimero = propio.stats.velocidad > rival.stats.velocidad;
  if (golpeRival < propio.hpActual || (golpeaPrimero && miGolpe >= rival.hpActual)) return null;

  const candidato = vivos(estado, lado)
    .filter((i) => i !== estado.activos[lado])
    .map((i) => {
      const banca = estado.equipos[lado][i];
      const recibe = Math.max(1, ...rival.ataques.map((a) => danioEsperado(rival, banca, a)));
      const pega = Math.max(...banca.ataques.map((a) => danioEsperado(banca, rival, a)));
      return { i, aguanta: banca.hpActual / recibe, pega };
    })
    .filter((c) => c.aguanta > 2)
    .sort((a, b) => b.pega - a.pega)[0];

  return candidato && candidato.pega > miGolpe ? candidato.i : null;
}

/**
 * @param {object} estado  estado del motor
 * @param {'facil'|'normal'|'dificil'} dificultad
 * @param {0|1} lado  lado que controla la IA (por defecto el 1, el rival)
 * @returns {{tipo:'atacar'|'cambiar', indice:number}}
 */
export function elegirAccion(estado, dificultad = 'normal', lado = 1, aleatorio = Math.random) {
  const propio = activo(estado, lado);
  const rival = activo(estado, 1 - lado);
  const alAzar = { tipo: 'atacar', indice: Math.floor(aleatorio() * propio.ataques.length) };
  const mejor = { tipo: 'atacar', indice: indiceMejorAtaque(propio, rival) };

  if (dificultad === 'facil') return alAzar;
  if (dificultad === 'normal') return aleatorio() < 0.7 ? mejor : alAzar;

  // Difícil: siempre el mejor ataque, salvo que convenga cambiar para no caer
  const relevo = relevoSiPeligra(estado, lado, propio, rival, mejor.indice);
  return relevo === null ? mejor : { tipo: 'cambiar', indice: relevo };
}
