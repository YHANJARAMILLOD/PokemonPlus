/**
 * game/motor.js — Dueño: Yhank · lo usa también el modo online de Samu
 * Motor de combate por turnos con FUNCIONES PURAS (reciben estado, devuelven estado nuevo).
 * Así el online solo sincroniza acciones por Firebase y cada navegador resuelve igual.
 *
 * Pokémon de combate:
 *   { id, nombre, tipos, sprite, spriteEspalda, nivel,
 *     stats: { hp, ataque, defensa, velocidad }, hpActual, ataques: [{ nombre, tipo, poder }] }
 *
 * Acción: { tipo: 'atacar', indice: 0|1 }  |  { tipo: 'cambiar', indice: 0..5 }
 *
 * Estado: { equipos: [A[], B[]], activos: [0, 0], turno: 1, log: string[], ganador: null|0|1 }
 */
import { calcularDanio } from './danio.js';

/**
 * TODO (Yhank): convierte un id de la API en Pokémon de combate (stats escalados al nivel,
 * hp = ((2*base*nivel)/100) + nivel + 10, ataques de ataquesPara()).
 */
export async function prepararPokemon(id, nivel = 50) {
  return null;
}

/** TODO (Yhank) */
export function crearBatalla(equipoA, equipoB) {
  return { equipos: [equipoA, equipoB], activos: [0, 0], turno: 1, log: [], ganador: null };
}

/**
 * TODO (Yhank): los cambios van primero; luego ataca el más rápido; si un activo cae,
 * entra el siguiente vivo. Agrega frases al log ("¡Es súper eficaz!").
 */
export function resolverTurno(estado, accionA, accionB, aleatorio = Math.random) {
  return estado;
}

/** @returns {null|0|1} índice del equipo ganador o null si sigue la pelea */
export function hayGanador(estado) {
  return estado.ganador;
}
