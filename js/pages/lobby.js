/**
 * pages/lobby.js — Dueño: Samu · controla pages/lobby.html
 * - Sin entrenador guardado (6 Pokémon) → volver a equipo.html.
 * - Muestra resumen del equipo y ataques elegidos.
 * - Modo CPU (Offline): tipo de rival + 3 dificultades → batalla.html?modo=cpu&dificultad=...
 * - Historial y marcador offline desde localStorage.
 * - Modo online: deja controles listos e indica estado si Firebase aún no está configurado.
 */
import { leerEntrenador, leerEstadisticas, guardarConfigBatalla, TAMANIO_EQUIPO } from '../utils/storage.js';
import { obtenerPokemon } from '../api/pokeapi.js';
import { mini } from '../api/sprites.js';
import { TIPOS_GEN1 } from '../components/typeFilter.js';
import { ataquesPara } from '../game/ataques.js';
import { DIFICULTADES } from '../game/ia.js';
import { firebaseListo, conectar } from '../online/firebase.js';
import { entrarEnLinea, escucharJugadores, cambiarEstado } from '../online/presencia.js';
import { buscarPartida, cancelarBusqueda } from '../online/matchmaking.js';
import { crearSala, unirseASala, normalizarCodigo } from '../online/sala.js';
import { $, el, nombreBonito, numeroPokedex } from '../utils/dom.js';

const resumenContenedor = $('#resumen-equipo');
const resumenConteo = $('#resumen-conteo');
const selectRival = $('#tipo-rival');
const contenedorStats = $('#estadisticas-offline');

function llenarOpcionesRival() {
  const opciones = [new Option('Aleatorio (todos los tipos)', '')];
  for (const [tipo, etiqueta] of Object.entries(TIPOS_GEN1)) {
    opciones.push(new Option(`Líder de ${etiqueta}`, tipo));
  }
  selectRival.replaceChildren(...opciones);
}

function crearTarjetaResumen({ id, nombre, tipos = [], ataques = [] }) {
  const card = el('article', `resumen-card tipo-${tipos[0] ?? 'pendiente'}`);
  const cabeza = el('div', 'resumen-card-cabeza');

  const img = el('img');
  img.src = mini(id);
  img.alt = '';
  img.width = 44;
  img.height = 44;
  img.decoding = 'async';

  const info = el('div');
  info.style.minWidth = '0';
  info.append(
    el('span', 'resumen-card-num', numeroPokedex(id)),
    el('span', 'resumen-card-nombre', nombre ? nombreBonito(nombre) : `Pokémon ${numeroPokedex(id)}`),
  );
  cabeza.append(img, info);

  const lista = el('ul', 'resumen-ataques');
  const ataquesAMostrar = ataques.length ? ataques : tipos.length ? ataquesPara(tipos) : [];
  for (const ataque of ataquesAMostrar.slice(0, 4)) {
    lista.append(el('li', '', ataque.nombre));
  }

  card.append(cabeza, lista);
  return card;
}

async function pintarResumenEquipo(entrenador) {
  resumenConteo.textContent = `${entrenador.equipo.length} Pokémon`;

  const tarjetasIniciales = entrenador.equipo.map((id, indice) =>
    crearTarjetaResumen({
      id,
      nombre: '',
      tipos: [],
      ataques: entrenador.ataquesPorSlot?.[indice] ?? [],
    }),
  );
  resumenContenedor.replaceChildren(...tarjetasIniciales);

  const detalles = await Promise.allSettled(entrenador.equipo.map((id) => obtenerPokemon(id)));
  const tarjetasCompletas = entrenador.equipo.map((id, indice) => {
    const res = detalles[indice];
    const guardado = entrenador.ataquesPorSlot?.[indice] ?? [];
    if (res.status === 'fulfilled') {
      const p = res.value;
      return crearTarjetaResumen({
        id: p.id,
        nombre: p.nombre,
        tipos: p.tipos,
        ataques: guardado.length ? guardado : ataquesPara(p.tipos),
      });
    }
    return tarjetasIniciales[indice];
  });
  resumenContenedor.replaceChildren(...tarjetasCompletas);
}

function pintarEstadisticasOffline() {
  const stats = leerEstadisticas();
  const total = stats.victorias + stats.derrotas;

  if (total === 0) {
    contenedorStats.replaceChildren(
      el('p', '', 'Aún no has jugado batallas offline. ¡Elige una dificultad para empezar!'),
    );
    return;
  }

  const metricas = el('div', 'metricas-offline');
  const crearMetrica = (valor, etiqueta) => {
    const caja = el('div', 'metrica');
    caja.append(el('span', 'metrica-valor', String(valor)), el('span', 'metrica-etiqueta', etiqueta));
    return caja;
  };
  metricas.append(
    crearMetrica(stats.victorias, 'Victorias'),
    crearMetrica(stats.derrotas, 'Derrotas'),
    crearMetrica(`${stats.racha} (máx. ${stats.mejorRacha})`, 'Racha actual'),
  );

  const lista = el('ul', 'historial-lista');
  for (const partida of stats.historial.slice(0, 5)) {
    const item = el('li', 'historial-item');
    const etiquetaDif = DIFICULTADES[partida.dificultad]?.etiqueta ?? 'Normal';
    const textoRival = partida.rival || `Rival ${etiquetaDif.toLowerCase()}`;
    const badge = el(
      'span',
      `historial-badge ${partida.gane ? 'victoria' : 'derrota'}`,
      partida.gane ? 'Victoria' : 'Derrota',
    );
    item.append(
      el('span', '', `${textoRival} (${etiquetaDif}) · ${partida.turnos} turnos · ${partida.sobrevivientes}/6 en pie`),
      badge,
    );
    lista.append(item);
  }

  contenedorStats.replaceChildren(metricas, lista);
}

function configurarModoCPU() {
  const botones = document.querySelectorAll('#modo-cpu [data-dificultad]');
  for (const boton of botones) {
    boton.addEventListener('click', () => {
      const dificultad = boton.dataset.dificultad || 'normal';
      const rival = selectRival.value;
      guardarConfigBatalla({ modo: 'cpu', dificultad, rival });
      const parametros = new URLSearchParams({ modo: 'cpu', dificultad });
      if (rival) parametros.set('rival', rival);
      location.href = `batalla.html?${parametros.toString()}`;
    });
  }
}

const ETIQUETA_ESTADO = {
  online: 'En línea',
  buscando: 'Buscando',
  en_partida: 'En partida',
};

function pintarJugadoresOnline(lista, miUid) {
  const contenedor = $('#jugadores-online');
  if (!lista.length) {
    contenedor.replaceChildren(el('li', 'jugador-online-vacio', 'No hay entrenadores conectados aún.'));
    return;
  }

  contenedor.replaceChildren(
    ...lista.map((jugador) => {
      const item = el('li', 'jugador-online');
      const nombre = jugador.uid === miUid ? `${jugador.nombre} (tú)` : jugador.nombre;
      const estado = jugador.estado in ETIQUETA_ESTADO ? jugador.estado : 'online';
      item.append(
        el('span', 'jugador-nombre', nombre),
        el('span', `jugador-estado ${estado}`, ETIQUETA_ESTADO[estado]),
      );
      return item;
    }),
  );
}

async function configurarPanelOnline(entrenador) {
  const estado = $('#estado-online');
  const botonBuscar = $('#buscar');
  const botonCrear = $('#crear-sala');
  const inputCodigo = $('#codigo-sala');
  const botonUnirse = $('#unirse');

  const fijarControles = (deshabilitado) => {
    botonBuscar.disabled = deshabilitado;
    botonCrear.disabled = deshabilitado;
    inputCodigo.disabled = deshabilitado;
    botonUnirse.disabled = deshabilitado;
  };

  if (!firebaseListo) {
    estado.textContent =
      'Modo online pendiente de configurar: pega tus credenciales en js/online/firebase-config.js.';
    fijarControles(true);
    return;
  }

  fijarControles(true);
  estado.textContent = 'Conectando con Firebase…';

  let conexion;
  try {
    conexion = await conectar();
    await entrarEnLinea(conexion.db, conexion.uid, entrenador);
  } catch (error) {
    estado.textContent = error?.message || 'No se pudo conectar al modo online.';
    return;
  }

  const { db, uid } = conexion;
  fijarControles(false);
  estado.textContent = 'Conectado. Busca una partida rápida o usa una sala por código.';

  const desuscribirJugadores = escucharJugadores(db, (lista) => pintarJugadoresOnline(lista, uid));
  let buscando = false;

  const entrarABatallaOnline = async (codigo) => {
    desuscribirJugadores?.();
    await cambiarEstado(db, uid, 'en_partida').catch(() => {});
    guardarConfigBatalla({ modo: 'online', sala: codigo });
    location.href = `batalla.html?modo=online&sala=${encodeURIComponent(codigo)}`;
  };

  botonBuscar.addEventListener('click', async () => {
    if (buscando) {
      buscando = false;
      botonBuscar.textContent = 'Buscar partida';
      botonCrear.disabled = false;
      inputCodigo.disabled = false;
      botonUnirse.disabled = false;
      estado.textContent = 'Búsqueda cancelada.';
      await cancelarBusqueda(db, uid).catch(() => {});
      await cambiarEstado(db, uid, 'online').catch(() => {});
      return;
    }

    buscando = true;
    botonBuscar.textContent = 'Cancelar búsqueda';
    botonCrear.disabled = true;
    inputCodigo.disabled = true;
    botonUnirse.disabled = true;
    estado.textContent = 'Buscando rival en línea…';

    try {
      await cambiarEstado(db, uid, 'buscando');
      const codigo = await buscarPartida(db, uid, entrenador);
      if (codigo && buscando) {
        await entrarABatallaOnline(codigo);
      }
    } catch (error) {
      buscando = false;
      botonBuscar.textContent = 'Buscar partida';
      botonCrear.disabled = false;
      inputCodigo.disabled = false;
      botonUnirse.disabled = false;
      estado.textContent = error?.message || 'No se pudo completar la búsqueda.';
      await cambiarEstado(db, uid, 'online').catch(() => {});
    }
  });

  botonCrear.addEventListener('click', async () => {
    fijarControles(true);
    estado.textContent = 'Creando sala…';
    try {
      const codigo = await crearSala(db, uid, entrenador);
      await entrarABatallaOnline(codigo);
    } catch (error) {
      fijarControles(false);
      estado.textContent = error?.message || 'No se pudo crear la sala.';
    }
  });

  const intentarUnirse = async () => {
    const codigoLimpio = normalizarCodigo(inputCodigo.value);
    inputCodigo.value = codigoLimpio;
    if (codigoLimpio.length !== 6) {
      estado.textContent = 'Escribe un código válido de 6 caracteres.';
      inputCodigo.focus();
      return;
    }

    fijarControles(true);
    estado.textContent = `Uniéndose a la sala ${codigoLimpio}…`;
    try {
      const codigo = await unirseASala(db, codigoLimpio, uid, entrenador);
      await entrarABatallaOnline(codigo);
    } catch (error) {
      fijarControles(false);
      estado.textContent = error?.message || 'No se pudo entrar a la sala.';
    }
  };

  botonUnirse.addEventListener('click', intentarUnirse);
  inputCodigo.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter') {
      evento.preventDefault();
      intentarUnirse();
    }
  });

  window.addEventListener('pagehide', () => {
    if (buscando) cancelarBusqueda(db, uid).catch(() => {});
  });
}

function iniciar() {
  const entrenador = leerEntrenador();
  if (!entrenador || entrenador.equipo.length !== TAMANIO_EQUIPO) {
    location.replace('equipo.html');
    return;
  }

  $('#saludo').textContent = `Hola, ${entrenador.nombre}`;
  llenarOpcionesRival();
  configurarModoCPU();
  configurarPanelOnline(entrenador);
  pintarEstadisticasOffline();
  pintarResumenEquipo(entrenador);
}

iniciar();
