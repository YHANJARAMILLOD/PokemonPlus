/**
 * pages/batalla.js — Dueños: Yhank (modo cpu) · Samu (modo online)
 * Lee ?modo=cpu&dificultad=...  o  ?modo=online&sala=CODIGO
 * Pinta la arena (gif de frente para el rival, de espaldas para el jugador), barras de PS,
 * botones de ataque/cambio y el registro de turnos. La lógica está en game/motor.js.
 */
import { prepararPokemon, crearBatalla, resolverTurno, hayGanador } from '../game/motor.js';
import { DIFICULTADES, equipoAleatorio, elegirAccion } from '../game/ia.js';
import { crearBarra } from '../components/statBar.js';
import { leerEntrenador } from '../utils/storage.js';
import { $, el } from '../utils/dom.js';

const parametros = new URLSearchParams(location.search);
const modo = parametros.get('modo') ?? 'cpu';

/** TODO (Yhank): preparar los dos equipos, crear la batalla y el ciclo de turnos contra elegirAccion(). */
async function iniciarCPU(dificultad) {}

/** TODO (Samu): conectar a la sala, enviar acciones y resolver cuando lleguen las dos. */
async function iniciarOnline(codigo) {}

$('#registro').append(el('li', '', `Batalla (${modo}) en construcción.`));
if (modo === 'online') iniciarOnline(parametros.get('sala'));
else iniciarCPU(parametros.get('dificultad') ?? 'normal');
