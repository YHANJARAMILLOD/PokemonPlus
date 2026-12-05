/**
 * game/danio.js — Dueño: Yhank
 * Fórmula de daño Gen I simplificada:
 *   base = ((2*nivel/5 + 2) * poder * ataque / defensa) / 50 + 2
 *   daño = base × STAB (1.5 si el ataque es de un tipo del atacante) × efectividad × aleatorio(0.85–1)
 */
import { efectividad } from './tipos.js';

/**
 * TODO (Yhank)
 * @param {object} atacante  Pokémon de combate (ver contrato en README)
 * @param {object} defensor  Pokémon de combate
 * @param {{nombre, tipo, poder}} ataque
 * @param {() => number} aleatorio  inyectable para que el online dé el mismo resultado a los dos
 * @returns {{ danio:number, multiplicador:number }}
 */
export function calcularDanio(atacante, defensor, ataque, aleatorio = Math.random) {
  const multiplicador = efectividad(ataque.tipo, defensor.tipos);
  return { danio: 0, multiplicador };
}
