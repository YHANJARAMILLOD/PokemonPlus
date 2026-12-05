/**
 * online/presencia.js — Dueño: Samu
 * Nodo /jugadores/{uid}: { nombre, equipo:[ids], estado:'online'|'buscando'|'en_partida', ultimaConexion }
 * Con onDisconnect().remove() el jugador desaparece solo al cerrar la pestaña.
 */

/** TODO (Samu) */
export async function entrarEnLinea(db, uid, entrenador) {}

/** TODO (Samu): onValue('/jugadores') → lista para pintar "jugadores en línea" en el lobby. */
export function escucharJugadores(db, alCambiar) {}

/** TODO (Samu) */
export async function cambiarEstado(db, uid, estado) {}
