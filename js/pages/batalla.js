/**
 * pages/batalla.js — Dueños: Yhank (modo cpu) · Samu (modo online)
 * Lee ?modo=cpu&dificultad=facil|normal|dificil  o  ?modo=online&sala=CODIGO
 * La interfaz está en components/arena.js y las reglas en game/motor.js.
 */
import { prepararEquipo, crearBatalla, resolverTurno, hayGanador } from '../game/motor.js';
import { DIFICULTADES, equipoAleatorio, elegirAccion } from '../game/ia.js';
import { crearArena } from '../components/arena.js';
import { leerEntrenador } from '../utils/storage.js';
import { $, mostrarMensaje, mostrarError } from '../utils/dom.js';

const parametros = new URLSearchParams(location.search);
const modo = parametros.get('modo') ?? 'cpu';
const contenedor = $('#batalla');
const NIVEL_JUGADOR = 50;

/** Modo contra el entrenador virtual. */
async function iniciarCPU(dificultadPedida) {
  const dificultad = DIFICULTADES[dificultadPedida] ? dificultadPedida : 'normal';
  const config = DIFICULTADES[dificultad];
  const nombreRival = `Rival ${config.etiqueta.toLowerCase()}`;
  document.title = `PokémonPlus: batalla contra el rival ${config.etiqueta.toLowerCase()}`;

  // Si todavía no armó equipo (o equipo.html aún no está listo), juega con uno al azar
  let entrenador = leerEntrenador();
  let aviso = '';
  if (!entrenador?.equipo?.length) {
    entrenador = { nombre: 'Tú', equipo: equipoAleatorio() };
    aviso = 'Todavía no tienes equipo, así que te tocaron 6 Pokémon al azar. Arma el tuyo en Jugar.';
  }

  mostrarMensaje(contenedor, 'Preparando la batalla…');
  let estado;
  try {
    const [mio, rival] = await Promise.all([
      prepararEquipo(entrenador.equipo, NIVEL_JUGADOR, entrenador.ataquesPorSlot),
      prepararEquipo(equipoAleatorio(), config.nivel),
    ]);
    estado = crearBatalla(mio, rival);
  } catch {
    mostrarError(contenedor, 'No se pudieron traer los Pokémon desde PokeAPI. Revisa tu conexión.', () =>
      iniciarCPU(dificultad),
    );
    return;
  }

  const arena = crearArena(contenedor, {
    miLado: 0,
    nombres: [entrenador.nombre, nombreRival],
    aviso,
    alElegir: jugarTurno,
  });
  arena.pintar(estado);
  arena.escribir(`¡${nombreRival} te desafía! Sus Pokémon son de nivel ${config.nivel}; los tuyos, de nivel ${NIVEL_JUGADOR}.`);

  async function jugarTurno(miAccion) {
    arena.bloquear(true);
    const anterior = estado;
    estado = resolverTurno(estado, miAccion, elegirAccion(estado, dificultad, 1));
    await arena.reproducir(anterior, estado);

    if (hayGanador(estado) === null) {
      arena.bloquear(false);
      return;
    }
    const gane = hayGanador(estado) === 0;
    arena.mostrarFinal({
      titulo: gane ? '¡Ganaste!' : 'Perdiste',
      texto: gane
        ? `Derrotaste al ${nombreRival.toLowerCase()} en ${estado.turno - 1} turnos.`
        : `El ${nombreRival.toLowerCase()} ganó esta vez. Prueba con otro equipo o con otra dificultad.`,
      acciones: [
        { texto: 'Revancha', alHacer: () => location.reload() },
        { texto: 'Elegir otra dificultad', href: 'lobby.html' },
        { texto: 'Ver catálogo', href: '../index.html' },
      ],
    });
  }
}

/**
 * TODO (Samu): modo online.
 * - Conectar a /salas/{codigo}, preparar los dos equipos con prepararEquipo() y crearBatalla().
 * - crearArena(contenedor, { miLado: 0 si eres host, 1 si eres invitado, nombres, alElegir })
 *   y en alElegir escribir la acción en /salas/{codigo}/acciones/{uid}.
 * - Cuando estén las dos acciones: resolverTurno(estado, accionHost, accionInvitado, aleatorio)
 *   con aleatorio = crearAleatorio(semilla + turno) (game/motor.js) y arena.reproducir(anterior, nuevo).
 */
async function iniciarOnline(codigo) {
  mostrarMensaje(contenedor, `El modo online (sala ${codigo ?? 'sin código'}) todavía está en construcción.`);
}

if (modo === 'online') iniciarOnline(parametros.get('sala'));
else iniciarCPU(parametros.get('dificultad') ?? 'normal');
