/**
 * online/matchmaking.js — Dueño: Samu
 * Cola /cola/{uid}: { nombre, desde: serverTimestamp }.
 * Emparejar con runTransaction sobre /cola: el que encuentra a otro esperando crea la sala
 * y borra a los dos de la cola; el otro se entera escuchando /jugadores/{uid}/sala.
 */

/** TODO (Samu) @returns {Promise<string>} código de la sala asignada */
export async function buscarPartida(db, uid, entrenador) {
  return '';
}

/** TODO (Samu) */
export async function cancelarBusqueda(db, uid) {}
