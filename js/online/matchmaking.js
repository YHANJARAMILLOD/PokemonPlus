/**
 * online/matchmaking.js — Dueño: Samu
 * Cola /cola/{uid}: { nombre, equipo, ataquesPorSlot?, desde, reservado, sala }.
 * Empareja con runTransaction sobre /cola: quien encuentra a otro en espera lo reserva,
 * crea /salas/{codigo} con ambos equipos y escribe /cola/{otroUid}/sala = codigo.
 */
import { cargarDatabaseSdk } from './firebase.js';
import { crearSala } from './sala.js';

const TIEMPO_EXPIRACION_COLA_MS = 5 * 60 * 1000;
const busquedasActivas = new Map();

/**
 * Busca rival en /cola; si no hay ninguno disponible, espera hasta que otro empareje
 * o se llame a cancelarBusqueda().
 * @returns {Promise<string | null>} código de la sala o null si se canceló
 */
export async function buscarPartida(db, uid, entrenador, sdk) {
  const dbSdk = sdk ?? (await cargarDatabaseSdk());
  const { ref, runTransaction, update, remove, onValue, onDisconnect } = dbSdk;

  busquedasActivas.get(uid)?.();
  const estadoBusqueda = { cancelada: false, cancelar: null };
  const abortar = () => {
    estadoBusqueda.cancelada = true;
    estadoBusqueda.cancelar?.();
  };
  busquedasActivas.set(uid, abortar);

  let emparejado = null;
  const colaRef = ref(db, 'cola');

  const resultado = await runTransaction(colaRef, (colaActual) => {
    emparejado = null;
    const ahora = Date.now();
    const cola = colaActual && typeof colaActual === 'object' ? { ...colaActual } : {};

    for (const [id, entrada] of Object.entries(cola)) {
      if (!entrada || (Number.isFinite(entrada.desde) && ahora - entrada.desde > TIEMPO_EXPIRACION_COLA_MS)) {
        delete cola[id];
      }
    }

    const candidato = Object.entries(cola).find(
      ([otroUid, entrada]) => otroUid !== uid && entrada && !entrada.reservado && !entrada.sala,
    );

    if (candidato) {
      const [otroUid, entrada] = candidato;
      cola[otroUid] = { ...entrada, reservado: uid };
      delete cola[uid];
      emparejado = { otroUid, entrada };
      return cola;
    }

    const ataquesPorSlot =
      Array.isArray(entrenador?.ataquesPorSlot) && entrenador.ataquesPorSlot.length
        ? entrenador.ataquesPorSlot
        : null;

    cola[uid] = {
      nombre: entrenador?.nombre ?? 'Entrenador',
      equipo: Array.isArray(entrenador?.equipo) ? entrenador.equipo : [],
      ...(ataquesPorSlot ? { ataquesPorSlot } : {}),
      desde: ahora,
      reservado: null,
      sala: null,
    };
    return cola;
  });

  if (!resultado.committed) {
    if (busquedasActivas.get(uid) === abortar) busquedasActivas.delete(uid);
    throw new Error('No se pudo acceder a la cola de emparejamiento.');
  }

  if (emparejado) {
    if (busquedasActivas.get(uid) === abortar) busquedasActivas.delete(uid);
    const { otroUid, entrada } = emparejado;
    const codigo = await crearSala(
      db,
      uid,
      entrenador,
      { invitadoUid: otroUid, invitadoEntrenador: entrada },
      dbSdk,
    );
    await update(ref(db, `cola/${otroUid}`), { sala: codigo });
    return codigo;
  }

  const miColaRef = ref(db, `cola/${uid}`);
  if (estadoBusqueda.cancelada) {
    if (busquedasActivas.get(uid) === abortar) busquedasActivas.delete(uid);
    await remove(miColaRef).catch(() => {});
    return null;
  }

  await onDisconnect(miColaRef).remove();
  if (estadoBusqueda.cancelada) {
    if (busquedasActivas.get(uid) === abortar) busquedasActivas.delete(uid);
    await remove(miColaRef).catch(() => {});
    return null;
  }

  return new Promise((resolver) => {
    let resuelto = false;
    let desuscribir = null;

    const finalizar = (codigo) => {
      if (resuelto) return;
      resuelto = true;
      if (busquedasActivas.get(uid) === abortar) busquedasActivas.delete(uid);
      desuscribir?.();
      resolver(codigo);
    };

    estadoBusqueda.cancelar = () => finalizar(null);
    if (estadoBusqueda.cancelada) {
      finalizar(null);
      return;
    }

    desuscribir = onValue(miColaRef, (snapshot) => {
      const val = snapshot.val();
      if (val?.sala) {
        const codigo = val.sala;
        remove(miColaRef).catch(() => {});
        finalizar(codigo);
      }
    });
  });
}

export async function cancelarBusqueda(db, uid, sdk) {
  busquedasActivas.get(uid)?.();
  const { ref, remove } = sdk ?? (await cargarDatabaseSdk());
  await remove(ref(db, `cola/${uid}`));
}
