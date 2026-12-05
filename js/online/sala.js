/**
 * online/sala.js — Dueño: Samu
 * /salas/{codigo}: { host, invitado, estado:'esperando'|'jugando'|'terminada', equipos, turno,
 *                    acciones: { [uid]: accion }, semilla, log }
 * Cada turno los dos escriben su acción; cuando hay dos, ambos navegadores llaman
 * resolverTurno() del motor (game/motor.js) con la misma semilla → mismo resultado.
 */

/** TODO (Samu): código de 6 letras/números. */
export function generarCodigo() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

/** TODO (Samu) */
export async function crearSala(db, uid, entrenador) {
  return generarCodigo();
}

/** TODO (Samu) */
export async function unirseASala(db, codigo, uid, entrenador) {}

/** TODO (Samu) */
export async function enviarAccion(db, codigo, uid, accion) {}

/** TODO (Samu): onValue('/salas/{codigo}') */
export function escucharSala(db, codigo, alCambiar) {}
