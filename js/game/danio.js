/**
 * game/danio.js — Dueño: Yhank
 * Fórmula de daño Gen I simplificada:
 *   base = ((2*nivel/5 + 2) * poder * ataque / defensa) / 50 + 2
 *   daño = base × STAB (1.5 si el ataque es de un tipo del atacante) × efectividad
 *          × crítico (1.5, probabilidad 1/16) × aleatorio(0.85–1)
 */
import { efectividad } from './tipos.js';

/**
 * @param {object} atacante  Pokémon de combate (ver contrato en README)
 * @param {object} defensor  Pokémon de combate
 * @param {{nombre, tipo, poder}} ataque
 * @param {() => number} aleatorio  inyectable: en línea los dos navegadores usan la misma semilla
 * @returns {{ danio:number, multiplicador:number, critico:boolean }}
 */
export function calcularDanio(atacante, defensor, ataque, aleatorio = Math.random) {
  const multiplicador = efectividad(ataque.tipo, defensor.tipos);
  if (multiplicador === 0) return { danio: 0, multiplicador, critico: false };

  const critico = aleatorio() < 1 / 16;
  const azar = 0.85 + aleatorio() * 0.15;
  const stab = atacante.tipos.includes(ataque.tipo) ? 1.5 : 1;
  const base =
    (((2 * atacante.nivel) / 5 + 2) * ataque.poder * (atacante.stats.ataque / defensor.stats.defensa)) / 50 + 2;

  const danio = Math.max(1, Math.floor(base * stab * multiplicador * (critico ? 1.5 : 1) * azar));
  return { danio, multiplicador, critico };
}

/** Daño "promedio" sin crítico ni azar: lo usa la IA para comparar ataques. */
export function danioEsperado(atacante, defensor, ataque) {
  return calcularDanio(atacante, defensor, ataque, () => 0.5).danio;
}
