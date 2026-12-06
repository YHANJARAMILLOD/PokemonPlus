/**
 * game/motor.js — Dueño: Yhank · lo usa también el modo online de Samu
 * Motor de combate por turnos con FUNCIONES PURAS: reciben un estado y devuelven uno nuevo,
 * sin tocar el DOM. Así el modo online solo sincroniza acciones por Firebase y cada navegador
 * calcula lo mismo (usando crearAleatorio(semilla) en vez de Math.random).
 *
 * Pokémon de combate:
 *   { id, nombre, tipos, sprite, spriteEspalda, nivel,
 *     stats: { hp, ataque, defensa, velocidad }, hpActual, ataques: [{ nombre, tipo, poder }] }
 *
 * Acción: { tipo: 'atacar', indice: 0|1 }  |  { tipo: 'cambiar', indice: 0..5 }
 *
 * Estado: { equipos: [A[], B[]], activos: [0, 0], turno: 1, ganador: null|0|1,
 *           eventos: [...] (lo que pasó en el último turno), log: [...] (todos los eventos) }
 *
 * Eventos (la interfaz los convierte en texto y animaciones):
 *   { tipo: 'cambio',     lado, indice }                    el jugador cambió de Pokémon
 *   { tipo: 'ataque',     lado, indice, objetivo, ataque, danio, multiplicador, critico, hpRestante }
 *   { tipo: 'debilitado', lado, indice }
 *   { tipo: 'entra',      lado, indice }                    sale el siguiente tras un debilitado
 *   { tipo: 'fin',        ganador }
 */
import { obtenerPokemon } from '../api/pokeapi.js';
import { gifFrente, gifEspalda } from '../api/sprites.js';
import { calcularDanio } from './danio.js';
import { ataquesPara, enriquecerEfectoPropio } from './ataques.js';

// Stats a un nivel dado (fórmula de los juegos, sin IV ni EV)
const statAlNivel = (base, nivel) => Math.floor((2 * base * nivel) / 100) + 5;
const hpAlNivel = (base, nivel) => Math.floor((2 * base * nivel) / 100) + nivel + 10;

/**
 * Convierte un id de la API en Pokémon de combate.
 * "ataque" usa el mayor entre Ataque y At. especial; "defensa" el promedio de las dos defensas,
 * porque los ataques del juego no distinguen físico de especial.
 */
export async function prepararPokemon(id, nivel = 50, ataquesPersonalizados = null) {
  const p = await obtenerPokemon(id);
  const s = p.stats;
  const hp = hpAlNivel(s.hp, nivel);
  const validos = Array.isArray(ataquesPersonalizados)
    ? ataquesPersonalizados
        .filter((a) => a && typeof a.nombre === 'string' && typeof a.tipo === 'string' && Number(a.poder) > 0)
        .slice(0, 4)
        .map(enriquecerEfectoPropio)
    : [];

  return {
    id: p.id,
    nombre: p.nombre,
    tipos: p.tipos,
    nivel,
    sprite: gifFrente(p.id),
    spriteEspalda: gifEspalda(p.id),
    stats: {
      hp,
      ataque: statAlNivel(Math.max(s.ataque, s.ataqueEspecial), nivel),
      defensa: statAlNivel(Math.round((s.defensa + s.defensaEspecial) / 2), nivel),
      velocidad: statAlNivel(s.velocidad, nivel),
    },
    hpActual: hp,
    ataques: validos.length ? validos : ataquesPara(p.tipos),
  };
}

/** Prepara un equipo completo en paralelo. */
export const prepararEquipo = (ids, nivel = 50, ataquesPorSlot = null) =>
  Promise.all(ids.map((id, i) => prepararPokemon(id, nivel, ataquesPorSlot?.[i])));

export function crearBatalla(equipoA, equipoB) {
  return {
    equipos: [structuredClone(equipoA), structuredClone(equipoB)],
    activos: [0, 0],
    turno: 1,
    ganador: null,
    eventos: [],
    log: [],
  };
}

/** Pokémon que está peleando en un lado. */
export const activo = (estado, lado) => estado.equipos[lado][estado.activos[lado]];

/** Índices de los Pokémon que siguen en pie en un lado. */
export const vivos = (estado, lado) =>
  estado.equipos[lado].flatMap((p, i) => (p.hpActual > 0 ? [i] : []));

/** ¿La acción se puede hacer? (para validar lo que llega por la red) */
export function accionValida(estado, lado, accion) {
  if (accion?.tipo === 'atacar') return accion.indice >= 0 && accion.indice < activo(estado, lado).ataques.length;
  if (accion?.tipo === 'cambiar') {
    const destino = estado.equipos[lado][accion.indice];
    return Boolean(destino) && destino.hpActual > 0 && accion.indice !== estado.activos[lado];
  }
  return false;
}

/**
 * Resuelve un turno: primero los cambios, luego ataca el más rápido (empate: al azar).
 * Si un Pokémon cae, entra el siguiente que siga en pie y ya no ataca en ese turno.
 */
export function resolverTurno(estado, accionA, accionB, aleatorio = Math.random) {
  if (estado.ganador !== null) return estado;
  const e = structuredClone(estado);
  e.eventos = [];
  const registrar = (evento) => {
    e.eventos.push(evento);
    e.log.push({ turno: e.turno, ...evento });
  };
  const acciones = [accionA, accionB];

  // 1. Cambios
  acciones.forEach((accion, lado) => {
    if (accion?.tipo !== 'cambiar' || !accionValida(e, lado, accion)) return;
    e.activos[lado] = accion.indice;
    registrar({ tipo: 'cambio', lado, indice: accion.indice });
  });

  // 2. Ataques, en orden de velocidad
  const alEmpezar = [...e.activos];
  const atacantes = [0, 1].filter((lado) => acciones[lado]?.tipo === 'atacar');
  if (atacantes.length === 2) {
    const [vA, vB] = [activo(e, 0).stats.velocidad, activo(e, 1).stats.velocidad];
    const primeroB = vB > vA || (vA === vB && aleatorio() < 0.5);
    if (primeroB) atacantes.reverse();
  }

  for (const lado of atacantes) {
    const atacante = activo(e, lado);
    if (e.activos[lado] !== alEmpezar[lado] || atacante.hpActual <= 0) continue;

    const otro = 1 - lado;
    const defensor = activo(e, otro);
    const ataque = atacante.ataques[acciones[lado].indice] ?? atacante.ataques[0];
    const { danio, multiplicador, critico } = calcularDanio(atacante, defensor, ataque, aleatorio);
    defensor.hpActual = Math.max(0, defensor.hpActual - danio);
    registrar({
      tipo: 'ataque', lado, indice: e.activos[lado], objetivo: e.activos[otro],
      ataque, danio, multiplicador, critico, hpRestante: defensor.hpActual,
    });

    if (defensor.hpActual === 0) {
      registrar({ tipo: 'debilitado', lado: otro, indice: e.activos[otro] });
    }

    let danioPropio = 0;
    if (ataque.seDebilita) {
      danioPropio = atacante.hpActual;
    } else if (ataque.retroceso > 0 && danio > 0) {
      danioPropio = Math.max(1, Math.round((danio * ataque.retroceso) / 100));
    } else if (ataque.retrocesoSiFalla && multiplicador === 0) {
      danioPropio = Math.max(1, Math.floor(atacante.stats.hp / 2));
    }

    if (danioPropio > 0) {
      atacante.hpActual = Math.max(0, atacante.hpActual - danioPropio);
      registrar({
        tipo: 'autodanio',
        lado,
        indice: e.activos[lado],
        ataque,
        danio: danioPropio,
        hpRestante: atacante.hpActual,
        sacrificio: Boolean(ataque.seDebilita),
      });
      if (atacante.hpActual === 0) {
        registrar({ tipo: 'debilitado', lado, indice: e.activos[lado] });
      }
    }

    const defCayo = defensor.hpActual === 0;
    const atqCayo = atacante.hpActual === 0;
    if (defCayo || atqCayo) {
      const sigOtro = defCayo ? vivos(e, otro)[0] : e.activos[otro];
      const sigLado = atqCayo ? vivos(e, lado)[0] : e.activos[lado];

      if (defCayo && sigOtro === undefined && atqCayo && sigLado === undefined) {
        e.ganador = ataque.seDebilita ? otro : lado;
        registrar({ tipo: 'fin', ganador: e.ganador });
        break;
      }
      if (defCayo && sigOtro === undefined) {
        e.ganador = lado;
        registrar({ tipo: 'fin', ganador: lado });
        break;
      }
      if (atqCayo && sigLado === undefined) {
        e.ganador = otro;
        registrar({ tipo: 'fin', ganador: otro });
        break;
      }
      if (defCayo) {
        e.activos[otro] = sigOtro;
        registrar({ tipo: 'entra', lado: otro, indice: sigOtro });
      }
      if (atqCayo) {
        e.activos[lado] = sigLado;
        registrar({ tipo: 'entra', lado, indice: sigLado });
      }
    }
  }

  e.turno += 1;
  return e;
}

/** @returns {null|0|1} índice del equipo ganador o null si sigue la pelea */
export const hayGanador = (estado) => estado.ganador;

/**
 * Generador de números aleatorios con semilla (mulberry32): misma semilla → misma secuencia.
 * Para el modo online: los dos navegadores usan crearAleatorio(semilla de la sala).
 */
export function crearAleatorio(semilla) {
  let a = Number(semilla) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
