/**
 * online/presencia.js — Dueño: Samu
 * Nodo /jugadores/{uid}: { nombre, equipo:[ids], estado:'online'|'buscando'|'en_partida', ultimaConexion }
 * Con onDisconnect().remove() el jugador desaparece solo al cerrar la pestaña.
 */
import { cargarDatabaseSdk } from './firebase.js';

export async function entrarEnLinea(db, uid, entrenador, sdk) {
  const { ref, set, onDisconnect, serverTimestamp } = sdk ?? (await cargarDatabaseSdk());
  const jugadorRef = ref(db, `jugadores/${uid}`);
  await onDisconnect(jugadorRef).remove();
  await set(jugadorRef, {
    nombre: entrenador?.nombre ?? 'Entrenador',
    equipo: Array.isArray(entrenador?.equipo) ? entrenador.equipo : [],
    estado: 'online',
    ultimaConexion: serverTimestamp(),
  });
}

export async function salirDeLinea(db, uid, sdk) {
  const { ref, remove } = sdk ?? (await cargarDatabaseSdk());
  await remove(ref(db, `jugadores/${uid}`));
}

export async function cambiarEstado(db, uid, estado, sdk) {
  const { ref, update, serverTimestamp } = sdk ?? (await cargarDatabaseSdk());
  await update(ref(db, `jugadores/${uid}`), {
    estado,
    ultimaConexion: serverTimestamp(),
  });
}

/** Suscribe a /jugadores y entrega la lista ordenada al callback; devuelve función para desuscribir. */
export function escucharJugadores(db, alCambiar, sdk) {
  let cancelado = false;
  let desuscribir = null;

  const suscribir = ({ ref, onValue }) => {
    if (cancelado) return;
    desuscribir = onValue(ref(db, 'jugadores'), (snapshot) => {
      const datos = snapshot.val() ?? {};
      const lista = Object.entries(datos)
        .filter(([, v]) => v && typeof v.nombre === 'string')
        .map(([id, v]) => ({
          uid: id,
          nombre: v.nombre,
          equipo: Array.isArray(v.equipo) ? v.equipo : [],
          estado: v.estado ?? 'online',
          ultimaConexion: Number(v.ultimaConexion) || 0,
        }))
        .sort((a, b) => b.ultimaConexion - a.ultimaConexion || a.nombre.localeCompare(b.nombre, 'es'));
      alCambiar(lista);
    });
  };

  if (sdk) {
    suscribir(sdk);
  } else {
    cargarDatabaseSdk().then(suscribir).catch(() => {});
  }

  return () => {
    cancelado = true;
    desuscribir?.();
  };
}
