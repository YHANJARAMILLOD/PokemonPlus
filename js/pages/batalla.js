/**
 * pages/batalla.js — Dueños: Yhank (modo cpu) · Samu (modo online)
 * Lee ?modo=cpu&dificultad=facil|normal|dificil[&rival=tipo]  o  ?modo=online&sala=CODIGO
 * La interfaz está en components/arena.js y las reglas en game/motor.js.
 */
import { obtenerPorTipo } from '../api/pokeapi.js';
import { prepararEquipo, crearBatalla, resolverTurno, hayGanador, vivos, crearAleatorio } from '../game/motor.js';
import { DIFICULTADES, equipoAleatorio, elegirAccion } from '../game/ia.js';
import { TIPOS_GEN1, nombreTipo } from '../components/typeFilter.js';
import { crearArena } from '../components/arena.js';
import { firebaseListo, conectar } from '../online/firebase.js';
import { entrarEnLinea, cambiarEstado } from '../online/presencia.js';
import {
  escucharSala,
  unirseASala,
  enviarAccion,
  rendirseEnSala,
  marcarSalaTerminada,
  eliminarSalaSiEsperando,
  normalizarCodigo,
} from '../online/sala.js';
import {
  leerEntrenador,
  registrarResultadoOffline,
  guardarConfigBatalla,
  leerConfigBatalla,
  TAMANIO_EQUIPO,
} from '../utils/storage.js';
import { $, el, mostrarMensaje, mostrarError } from '../utils/dom.js';

const parametros = new URLSearchParams(location.search);
const tieneParametros =
  parametros.has('modo') || parametros.has('dificultad') || parametros.has('rival') || parametros.has('sala');
const configBatalla = tieneParametros
  ? {
      modo: parametros.get('modo') ?? 'cpu',
      dificultad: parametros.get('dificultad') ?? 'normal',
      rival: parametros.get('rival') ?? '',
      sala: parametros.get('sala') ?? null,
    }
  : (leerConfigBatalla() ?? { modo: 'cpu', dificultad: 'normal', rival: '', sala: null });
if (tieneParametros) guardarConfigBatalla(configBatalla);

const contenedor = $('#batalla');
const NIVEL_JUGADOR = 50;

function mezclar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

async function armarRivalCPU(dificultad, tipoRival) {
  const config = DIFICULTADES[dificultad];
  if (tipoRival && TIPOS_GEN1[tipoRival]) {
    const etiquetaTipo = nombreTipo(tipoRival);
    const lista = await obtenerPorTipo(tipoRival);
    const elegidos = mezclar(lista.map((p) => p.id)).slice(0, TAMANIO_EQUIPO);
    const usados = new Set(elegidos);

    if (elegidos.length < TAMANIO_EQUIPO) {
      for (const extra of equipoAleatorio(TAMANIO_EQUIPO * 2)) {
        if (elegidos.length >= TAMANIO_EQUIPO) break;
        if (!usados.has(extra)) {
          usados.add(extra);
          elegidos.push(extra);
        }
      }
    }

    return {
      ids: elegidos,
      nombreRival: `Líder de ${etiquetaTipo}`,
      etiquetaModo: `CPU · Líder ${etiquetaTipo} · ${config.etiqueta}`,
    };
  }

  return {
    ids: equipoAleatorio(TAMANIO_EQUIPO),
    nombreRival: `Rival ${config.etiqueta.toLowerCase()}`,
    etiquetaModo: `CPU · ${config.etiqueta}`,
  };
}

/** Modo contra el entrenador virtual. */
async function iniciarCPU(dificultadPedida, tipoRival) {
  const dificultad = DIFICULTADES[dificultadPedida] ? dificultadPedida : 'normal';
  const config = DIFICULTADES[dificultad];

  // Si todavía no armó equipo, juega con uno al azar y enlaza a equipo.html
  let entrenador = leerEntrenador();
  let aviso = '';
  if (!entrenador?.equipo?.length) {
    entrenador = { nombre: 'Tú', equipo: equipoAleatorio(TAMANIO_EQUIPO) };
    aviso = {
      texto: 'Todavía no tienes equipo, así que te tocaron 6 Pokémon al azar.',
      enlaceTexto: 'Arma el tuyo aquí',
      enlaceHref: 'equipo.html',
    };
  }

  mostrarMensaje(contenedor, 'Preparando la batalla…');
  let estado;
  let nombreRival;
  let etiquetaModo;
  try {
    const rival = await armarRivalCPU(dificultad, tipoRival);
    nombreRival = rival.nombreRival;
    etiquetaModo = rival.etiquetaModo;
    document.title = `PokémonPlus: batalla contra ${nombreRival}`;

    const [equipoJugador, equipoRival] = await Promise.all([
      prepararEquipo(entrenador.equipo, NIVEL_JUGADOR, entrenador.ataquesPorSlot),
      prepararEquipo(rival.ids, config.nivel),
    ]);
    estado = crearBatalla(equipoJugador, equipoRival);
  } catch {
    mostrarError(contenedor, 'No se pudieron traer los Pokémon desde PokeAPI. Revisa tu conexión.', () =>
      iniciarCPU(dificultad, tipoRival),
    );
    return;
  }

  let batallaTerminada = false;

  function finalizarBatalla({ gane, porRendicion = false }) {
    if (batallaTerminada) return;
    batallaTerminada = true;

    const turnos = Math.max(1, estado.turno - 1);
    const sobrevivientes = vivos(estado, 0).length;
    const stats = registrarResultadoOffline({
      dificultad,
      gane,
      turnos,
      sobrevivientes,
      rival: nombreRival,
    });

    if (porRendicion) {
      arena.escribir(`${entrenador.nombre} se retiró del combate.`, 'registro-fuerte');
    }

    arena.mostrarFinal({
      titulo: gane ? '¡Ganaste!' : porRendicion ? 'Te rendiste' : 'Perdiste',
      texto: gane
        ? `Derrotaste a ${nombreRival} en ${turnos} turnos.`
        : porRendicion
          ? `Te retiraste frente a ${nombreRival}. Ajusta tu equipo o tus ataques e inténtalo de nuevo.`
          : `${nombreRival} ganó esta vez. Prueba con otros ataques o con otra dificultad.`,
      resumen: [`${turnos} turnos`, `${sobrevivientes}/6 en pie`, `Racha: ${stats.racha}`],
      acciones: [
        { texto: 'Revancha', alHacer: () => location.reload() },
        { texto: 'Volver al lobby', href: 'lobby.html' },
        { texto: 'Editar equipo', href: 'equipo.html' },
      ],
    });
  }

  const arena = crearArena(contenedor, {
    miLado: 0,
    nombres: [entrenador.nombre, nombreRival],
    aviso,
    etiquetaModo,
    alRendirse: () => finalizarBatalla({ gane: false, porRendicion: true }),
    alElegir: jugarTurno,
  });
  arena.pintar(estado);
  arena.escribir(
    `¡${nombreRival} te desafía! Sus Pokémon son de nivel ${config.nivel}; los tuyos, de nivel ${NIVEL_JUGADOR}.`,
  );

  async function jugarTurno(miAccion) {
    if (batallaTerminada) return;
    arena.bloquear(true);
    const anterior = estado;
    estado = resolverTurno(estado, miAccion, elegirAccion(estado, dificultad, 1));
    await arena.reproducir(anterior, estado);
    if (batallaTerminada) return;

    if (hayGanador(estado) === null) {
      arena.bloquear(false);
      return;
    }
    finalizarBatalla({ gane: hayGanador(estado) === 0 });
  }
}

function mostrarAvisoConEnlace(texto, textoEnlace = 'Volver al lobby', href = 'lobby.html') {
  const caja = el('div', 'mensaje mensaje-error');
  caja.append(el('p', '', texto));
  const enlace = el('a', 'boton', textoEnlace);
  enlace.href = href;
  caja.append(enlace);
  contenedor.replaceChildren(caja);
}

function pintarEsperaSala(codigo, { alCancelar }) {
  const caja = el('section', 'sala-espera');
  const titulo = el('h2', '', `Sala ${codigo}`);
  const desc = el('p', '', 'Comparte este código o enlace con tu rival para empezar el combate:');
  const codigoNodo = el('p', 'sala-codigo', codigo);
  const avisoCopia = el('p', 'sala-aviso-copia');
  avisoCopia.setAttribute('aria-live', 'polite');

  const copiar = async (texto, mensaje) => {
    try {
      await navigator.clipboard.writeText(texto);
      avisoCopia.textContent = mensaje;
    } catch {
      avisoCopia.textContent = `Copia manualmente: ${texto}`;
    }
  };

  const acciones = el('div', 'sala-acciones');
  const btnCopiarCodigo = el('button', 'boton boton-principal', 'Copiar código');
  btnCopiarCodigo.type = 'button';
  btnCopiarCodigo.addEventListener('click', () => copiar(codigo, 'Código copiado al portapapeles.'));

  const enlaceSala = `${location.origin}${location.pathname}?modo=online&sala=${encodeURIComponent(codigo)}`;
  const btnCopiarEnlace = el('button', 'boton', 'Copiar enlace');
  btnCopiarEnlace.type = 'button';
  btnCopiarEnlace.addEventListener('click', () => copiar(enlaceSala, 'Enlace de invitación copiado.'));

  const btnCancelar = el('button', 'boton', 'Cancelar y volver al lobby');
  btnCancelar.type = 'button';
  btnCancelar.addEventListener('click', alCancelar);

  acciones.append(btnCopiarCodigo, btnCopiarEnlace, btnCancelar);
  caja.append(titulo, desc, codigoNodo, acciones, avisoCopia, el('p', 'sala-estado-texto', 'Esperando a que entre tu rival…'));
  contenedor.replaceChildren(caja);
}

/** Modo en línea sincronizado por Firebase Realtime Database. */
async function iniciarOnline(codigoCrudo) {
  const codigo = normalizarCodigo(codigoCrudo);
  if (!firebaseListo) {
    mostrarAvisoConEnlace(
      'El modo online aún no está configurado. Pega tus credenciales de Firebase en js/online/firebase-config.js.',
    );
    return;
  }
  if (codigo.length !== 6) {
    mostrarAvisoConEnlace('Falta un código de sala válido para jugar en línea.');
    return;
  }

  document.title = `PokémonPlus: Sala ${codigo}`;
  mostrarMensaje(contenedor, `Conectando con la sala ${codigo}…`);

  let db;
  let uid;
  try {
    ({ db, uid } = await conectar());
  } catch (error) {
    mostrarError(contenedor, error?.message || 'No se pudo conectar con Firebase.', () => iniciarOnline(codigo));
    return;
  }

  const entrenador = leerEntrenador() ?? {
    nombre: 'Invitado',
    equipo: equipoAleatorio(TAMANIO_EQUIPO),
  };

  entrarEnLinea(db, uid, entrenador)
    .then(() => cambiarEstado(db, uid, 'en_partida'))
    .catch(() => {});

  let arena = null;
  let estado = null;
  let preparando = false;
  let partidaIniciada = false;
  let batallaTerminada = false;
  let uniendo = false;
  let procesandoTurnos = false;
  let ultimaSala = null;
  let miLado = 0;
  let hostUid = '';
  let invitadoUid = '';
  let esperaPintada = false;

  const mostrarFinalOnline = ({ gane, porRendicion = false }) => {
    if (batallaTerminada) return;
    batallaTerminada = true;

    const turnos = Math.max(1, estado.turno - 1);
    const sobrevivientes = vivos(estado, miLado).length;
    const nombreRival = ultimaSala?.nombres?.[miLado === 0 ? invitadoUid : hostUid] ?? 'tu rival';

    if (porRendicion) {
      const meRendi = ultimaSala?.rendido === uid;
      arena.escribir(
        meRendi ? 'Te retiraste del combate.' : `${nombreRival} se retiró del combate.`,
        'registro-fuerte',
      );
    }

    arena.mostrarFinal({
      titulo: gane ? '¡Ganaste!' : porRendicion && ultimaSala?.rendido === uid ? 'Te rendiste' : 'Perdiste',
      texto: gane
        ? porRendicion
          ? `${nombreRival} se retiró de la sala ${codigo}.`
          : `Derrotaste a ${nombreRival} en ${turnos} turnos.`
        : porRendicion
          ? `Abandonaste el combate en la sala ${codigo}.`
          : `${nombreRival} ganó este combate en línea.`,
      resumen: [`Sala ${codigo}`, `${turnos} turnos`, `${sobrevivientes}/6 en pie`],
      acciones: [
        { texto: 'Volver al lobby', href: 'lobby.html' },
        { texto: 'Editar equipo', href: 'equipo.html' },
      ],
    });
    cambiarEstado(db, uid, 'online').catch(() => {});
  };

  const procesarActualizacion = async () => {
    if (!partidaIniciada || procesandoTurnos || batallaTerminada) return;
    procesandoTurnos = true;
    try {
      let continuar = true;
      while (continuar && !batallaTerminada) {
        continuar = false;
        while (
          hayGanador(estado) === null &&
          ultimaSala?.turnos?.[estado.turno]?.[hostUid] &&
          ultimaSala?.turnos?.[estado.turno]?.[invitadoUid]
        ) {
          const accHost = ultimaSala.turnos[estado.turno][hostUid];
          const accInv = ultimaSala.turnos[estado.turno][invitadoUid];
          const anterior = estado;
          const aleatorio = crearAleatorio((Number(ultimaSala.semilla) || 0) + anterior.turno);
          estado = resolverTurno(estado, accHost, accInv, aleatorio);
          await arena.reproducir(anterior, estado);
          continuar = true;
        }

        if (hayGanador(estado) !== null) {
          const ganadorLado = hayGanador(estado);
          const gane = ganadorLado === miLado;
          const ganadorUid = ganadorLado === 0 ? hostUid : invitadoUid;
          if (uid === hostUid && ultimaSala?.estado !== 'terminada') {
            marcarSalaTerminada(db, codigo, ganadorUid).catch(() => {});
          }
          mostrarFinalOnline({ gane, porRendicion: false });
          return;
        }

        if (ultimaSala?.rendido) {
          mostrarFinalOnline({ gane: ultimaSala.rendido !== uid, porRendicion: true });
          return;
        }
      }

      if (!batallaTerminada) {
        const yaEnvie = Boolean(ultimaSala?.turnos?.[estado.turno]?.[uid]);
        arena.bloquear(yaEnvie);
      }
    } finally {
      procesandoTurnos = false;
    }
  };

  const desuscribir = escucharSala(db, codigo, async (sala) => {
    ultimaSala = sala;

    if (!sala) {
      if (!partidaIniciada) {
        mostrarAvisoConEnlace(`La sala ${codigo} ya no existe o fue cancelada.`);
      }
      return;
    }

    if (sala.estado === 'esperando') {
      if (sala.host === uid) {
        if (!esperaPintada) {
          esperaPintada = true;
          pintarEsperaSala(codigo, {
            alCancelar: async () => {
              desuscribir();
              await eliminarSalaSiEsperando(db, codigo, uid).catch(() => {});
              await cambiarEstado(db, uid, 'online').catch(() => {});
              location.href = 'lobby.html';
            },
          });
        }
        return;
      }

      if (!sala.invitado && !uniendo) {
        uniendo = true;
        mostrarMensaje(contenedor, `Uniéndose a la sala ${codigo}…`);
        try {
          await unirseASala(db, codigo, uid, entrenador);
        } catch (error) {
          desuscribir();
          mostrarAvisoConEnlace(error?.message || 'No se pudo entrar a la sala.');
        } finally {
          uniendo = false;
        }
      }
      return;
    }

    if (sala.host !== uid && sala.invitado !== uid) {
      desuscribir();
      mostrarAvisoConEnlace('Esta sala ya está ocupada por otros dos jugadores.');
      return;
    }

    if (!partidaIniciada && !preparando) {
      preparando = true;
      hostUid = sala.host;
      invitadoUid = sala.invitado;
      miLado = uid === hostUid ? 0 : 1;
      mostrarMensaje(contenedor, 'Cargando los equipos del combate en línea…');

      try {
        const [eqHost, eqInv] = await Promise.all([
          prepararEquipo(sala.equipos?.[hostUid] ?? [], NIVEL_JUGADOR, sala.ataques?.[hostUid]),
          prepararEquipo(sala.equipos?.[invitadoUid] ?? [], NIVEL_JUGADOR, sala.ataques?.[invitadoUid]),
        ]);
        estado = crearBatalla(eqHost, eqInv);
        const nombres = [
          sala.nombres?.[hostUid] ?? 'Entrenador 1',
          sala.nombres?.[invitadoUid] ?? 'Entrenador 2',
        ];
        arena = crearArena(contenedor, {
          miLado,
          nombres,
          etiquetaModo: `Online · Sala ${codigo}`,
          alRendirse: () => rendirseEnSala(db, codigo, uid).catch(() => {}),
          alElegir: async (accion) => {
            if (batallaTerminada) return;
            arena.bloquear(true);
            arena.escribir('Elegiste tu jugada. Esperando al rival…');
            try {
              await enviarAccion(db, codigo, estado.turno, uid, accion);
            } catch {
              arena.escribir('No se pudo enviar tu jugada. Intenta de nuevo.', 'registro-fuerte');
              arena.bloquear(false);
            }
          },
        });
        arena.pintar(estado);
        arena.escribir(`¡Combate en línea iniciado en la sala ${codigo}!`);
        partidaIniciada = true;
      } catch {
        mostrarError(contenedor, 'No se pudieron preparar los Pokémon de la sala desde PokeAPI.', () =>
          location.reload(),
        );
      } finally {
        preparando = false;
      }
    }

    if (partidaIniciada) {
      await procesarActualizacion();
    }
  });
}

if (configBatalla.modo === 'online') iniciarOnline(configBatalla.sala);
else iniciarCPU(configBatalla.dificultad ?? 'normal', configBatalla.rival ?? '');
