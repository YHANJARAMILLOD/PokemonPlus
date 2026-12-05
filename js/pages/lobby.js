/**
 * pages/lobby.js — Dueño: Samu · controla pages/lobby.html
 * - Sin entrenador guardado → volver a equipo.html.
 * - Modo CPU: botón de dificultad → batalla.html?modo=cpu&dificultad=facil|normal|dificil
 * - Modo online: conectar Firebase, ponerse en línea, listar jugadores, buscar partida
 *   (matchmaking) o crear/unirse a sala por código → batalla.html?modo=online&sala=CODIGO
 */
import { leerEntrenador } from '../utils/storage.js';
import { firebaseListo, conectar } from '../online/firebase.js';
import { entrarEnLinea, escucharJugadores } from '../online/presencia.js';
import { buscarPartida } from '../online/matchmaking.js';
import { crearSala, unirseASala } from '../online/sala.js';
import { $ } from '../utils/dom.js';

const entrenador = leerEntrenador();

/** TODO (Samu) */
function iniciar() {
  if (entrenador) $('#saludo').textContent = `Hola, ${entrenador.nombre}`;
  $('#estado-online').textContent = firebaseListo ? '' : 'Modo online pendiente de configurar.';
}

iniciar();
