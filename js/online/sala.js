/**
 * online/sala.js — Dueño: Samu
 * /salas/{codigo}: { codigo, host, invitado, estado:'esperando'|'jugando'|'terminada',
 *                    nombres, equipos, ataques?, semilla, turno, turnos: { [turno]: { [uid]: accion } },
 *                    rendido?, ganador?, creadaEn }
 * Cada turno los dos escriben su acción en /turnos/{turno}/{uid}; cuando están las dos,
 * ambos navegadores llaman resolverTurno() con crearAleatorio(semilla + turno).
 */
import { cargarDatabaseSdk } from './firebase.js';

const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generarCodigo() {
  let codigo = '';
  for (let i = 0; i < 6; i++) {
    codigo += ALFABETO_CODIGO[Math.floor(Math.random() * ALFABETO_CODIGO.length)];
  }
  return codigo;
}

export function normalizarCodigo(texto) {
  return String(texto ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

const ataquesDeEntrenador = (entrenador) =>
  Array.isArray(entrenador?.ataquesPorSlot) && entrenador.ataquesPorSlot.length
    ? entrenador.ataquesPorSlot
    : null;

export async function crearSala(db, uid, entrenador, opciones = {}, sdk) {
  const { ref, runTransaction, serverTimestamp } = sdk ?? (await cargarDatabaseSdk());
  const { invitadoUid = null, invitadoEntrenador = null } = opciones ?? {};

  for (let intento = 0; intento < 5; intento++) {
    const codigo = generarCodigo();
    const semilla = Math.floor(Math.random() * 0xffffffff) >>> 0;
    const salaRef = ref(db, `salas/${codigo}`);

    const resultado = await runTransaction(salaRef, (actual) => {
      if (actual !== null) return;

      const nombres = { [uid]: entrenador?.nombre ?? 'Entrenador' };
      const equipos = { [uid]: Array.isArray(entrenador?.equipo) ? entrenador.equipo : [] };
      const ataques = {};
      const atqHost = ataquesDeEntrenador(entrenador);
      if (atqHost) ataques[uid] = atqHost;

      if (invitadoUid) {
        nombres[invitadoUid] = invitadoEntrenador?.nombre ?? 'Rival';
        equipos[invitadoUid] = Array.isArray(invitadoEntrenador?.equipo) ? invitadoEntrenador.equipo : [];
        const atqInv = ataquesDeEntrenador(invitadoEntrenador);
        if (atqInv) ataques[invitadoUid] = atqInv;
      }

      return {
        codigo,
        host: uid,
        invitado: invitadoUid ?? null,
        estado: invitadoUid ? 'jugando' : 'esperando',
        nombres,
        equipos,
        ...(Object.keys(ataques).length ? { ataques } : {}),
        semilla,
        turno: 1,
        creadaEn: serverTimestamp(),
      };
    });

    if (resultado.committed) return codigo;
  }

  throw new Error('No se pudo generar un código de sala disponible. Intenta de nuevo.');
}

export async function unirseASala(db, codigoCrudo, uid, entrenador, sdk) {
  const { ref, get, runTransaction } = sdk ?? (await cargarDatabaseSdk());
  const codigo = normalizarCodigo(codigoCrudo);
  if (codigo.length !== 6) {
    throw new Error('El código de sala debe tener exactamente 6 caracteres.');
  }

  const salaRef = ref(db, `salas/${codigo}`);
  const previo = await get(salaRef);
  if (!previo.exists()) {
    throw new Error('No existe una sala con ese código.');
  }

  const datosPrevios = previo.val();
  if (datosPrevios?.host === uid || datosPrevios?.invitado === uid) {
    return codigo;
  }
  if (datosPrevios?.estado === 'terminada') {
    throw new Error('Esa partida ya terminó.');
  }
  if (datosPrevios?.invitado) {
    throw new Error('Esa sala ya está llena.');
  }

  let motivoRechazo = '';
  const resultado = await runTransaction(salaRef, (actual) => {
    motivoRechazo = '';
    const base = actual ?? datosPrevios;
    if (!base) {
      motivoRechazo = 'No existe una sala con ese código.';
      return;
    }
    if (base.host === uid || base.invitado === uid) {
      return base;
    }
    if (base.estado === 'terminada') {
      motivoRechazo = 'Esa partida ya terminó.';
      return;
    }
    if (base.invitado) {
      motivoRechazo = 'Esa sala ya está llena.';
      return;
    }

    const nombres = { ...(base.nombres ?? {}), [uid]: entrenador?.nombre ?? 'Invitado' };
    const equipos = {
      ...(base.equipos ?? {}),
      [uid]: Array.isArray(entrenador?.equipo) ? entrenador.equipo : [],
    };
    const ataques = { ...(base.ataques ?? {}) };
    const atqInv = ataquesDeEntrenador(entrenador);
    if (atqInv) ataques[uid] = atqInv;

    return {
      ...base,
      invitado: uid,
      estado: 'jugando',
      nombres,
      equipos,
      ...(Object.keys(ataques).length ? { ataques } : {}),
    };
  });

  if (!resultado.committed) {
    throw new Error(motivoRechazo || 'No se pudo entrar a la sala.');
  }
  return codigo;
}

export async function enviarAccion(db, codigo, turno, uid, accion, sdk) {
  const { ref, set } = sdk ?? (await cargarDatabaseSdk());
  await set(ref(db, `salas/${codigo}/turnos/${turno}/${uid}`), {
    tipo: accion.tipo,
    indice: accion.indice,
  });
}

export async function rendirseEnSala(db, codigo, uid, sdk) {
  const { ref, update } = sdk ?? (await cargarDatabaseSdk());
  await update(ref(db, `salas/${codigo}`), {
    estado: 'terminada',
    rendido: uid,
  });
}

export async function marcarSalaTerminada(db, codigo, ganadorUid, sdk) {
  const { ref, update } = sdk ?? (await cargarDatabaseSdk());
  await update(ref(db, `salas/${codigo}`), {
    estado: 'terminada',
    ganador: ganadorUid,
  });
}

export async function eliminarSalaSiEsperando(db, codigo, uid, sdk) {
  const { ref, runTransaction } = sdk ?? (await cargarDatabaseSdk());
  await runTransaction(ref(db, `salas/${codigo}`), (actual) => {
    if (!actual) return actual;
    if (actual.host === uid && actual.estado === 'esperando') return null;
    return;
  });
}

export function escucharSala(db, codigo, alCambiar, sdk) {
  let cancelado = false;
  let desuscribir = null;

  const suscribir = ({ ref, onValue }) => {
    if (cancelado) return;
    desuscribir = onValue(ref(db, `salas/${codigo}`), (snapshot) => {
      alCambiar(snapshot.val());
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
