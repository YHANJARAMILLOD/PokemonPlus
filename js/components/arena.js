/**
 * components/arena.js — Dueño: Yhank · lo reutiliza Samu en el modo online
 * Pinta la batalla (los dos Pokémon, sus PS, los botones de ataque y de cambio y el registro)
 * y reproduce los eventos de cada turno con animaciones. No decide nada: cuando la persona
 * elige, llama a alElegir(accion) y quien la usa resuelve el turno con game/motor.js.
 *
 *   const arena = crearArena(contenedor, { miLado: 0, nombres: ['Ash', 'Rival'], alElegir });
 *   arena.pintar(estado);
 *   await arena.reproducir(estadoAnterior, estadoNuevo);
 */
import { mini } from '../api/sprites.js';
import { efectividad } from '../game/tipos.js';
import { activo } from '../game/motor.js';
import { crearChipTipo, nombreTipo } from './typeFilter.js';
import { el, nombreBonito, prefiereMenosMovimiento } from '../utils/dom.js';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function textoEfectividad(multiplicador) {
  if (multiplicador === 0) return 'No le afecta';
  if (multiplicador >= 2) return 'Súper eficaz';
  if (multiplicador < 1) return 'Poco eficaz';
  return '';
}

function etiquetaEfectoPropio(ataque) {
  if (ataque?.seDebilita) return 'Debilita al usuario';
  if (ataque?.retroceso > 0) return `Retroceso ${ataque.retroceso} %`;
  if (ataque?.retrocesoSiFalla) return 'Daño si no afecta';
  return '';
}

/**
 * @param {HTMLElement} contenedor
 * @param {{
 *   miLado?: 0|1,
 *   nombres: [string, string],
 *   alElegir: (accion) => void,
 *   aviso?: string | { texto:string, enlaceTexto:string, enlaceHref:string },
 *   etiquetaModo?: string,
 *   alRendirse?: (() => void) | null
 * }} opciones
 */
export function crearArena(
  contenedor,
  { miLado = 0, nombres, alElegir, aviso = '', etiquetaModo = '', alRendirse = null },
) {
  const suLado = 1 - miLado;
  let rapido = false;
  let finalMostrado = false;
  const pausaActual = () =>
    prefiereMenosMovimiento() ? (rapido ? 200 : 300) : rapido ? 380 : 950;

  // ---------- Estructura ----------
  const raiz = el('div', 'batalla');
  if (aviso) {
    const cajaAviso = el('p', 'batalla-aviso');
    if (typeof aviso === 'string') {
      cajaAviso.textContent = aviso;
    } else {
      cajaAviso.append(document.createTextNode(`${aviso.texto} `));
      if (aviso.enlaceTexto && aviso.enlaceHref) {
        const enlace = el('a', '', aviso.enlaceTexto);
        enlace.href = aviso.enlaceHref;
        cajaAviso.append(enlace);
      }
    }
    raiz.append(cajaAviso);
  }

  const barra = el('div', 'batalla-barra');
  const meta = el('div', 'batalla-meta');
  if (etiquetaModo) meta.append(el('span', 'batalla-badge', etiquetaModo));
  const indicadorTurno = el('span', 'batalla-turno', 'Turno 1');
  meta.append(indicadorTurno);

  const controlesBarra = el('div', 'batalla-controles');
  const botonVelocidad = el('button', 'boton boton-barra', 'Velocidad: 1×');
  botonVelocidad.type = 'button';
  botonVelocidad.setAttribute('aria-pressed', 'false');
  botonVelocidad.addEventListener('click', () => {
    rapido = !rapido;
    botonVelocidad.setAttribute('aria-pressed', String(rapido));
    botonVelocidad.textContent = rapido ? 'Velocidad: 2×' : 'Velocidad: 1×';
  });
  controlesBarra.append(botonVelocidad);

  let botonRendirse = null;
  let dialogoRendirse = null;
  if (alRendirse) {
    botonRendirse = el('button', 'boton boton-barra', 'Rendirse');
    botonRendirse.type = 'button';
    dialogoRendirse = el('dialog', 'dialogo-rendirse');
    dialogoRendirse.setAttribute('closedby', 'any');
    dialogoRendirse.setAttribute('aria-labelledby', 'titulo-rendirse');

    const cajaDialogo = el('div', 'dialogo-rendirse-caja');
    const tituloDialogo = el('h1', '', '¿Rendirse en esta batalla?');
    tituloDialogo.id = 'titulo-rendirse';
    const textoDialogo = el('p', '', 'Esta partida contará como derrota y reiniciará tu racha offline.');
    const accionesDialogo = el('div', 'dialogo-rendirse-acciones');

    const seguir = el('button', 'boton', 'Seguir peleando');
    seguir.type = 'button';
    seguir.autofocus = true;
    seguir.addEventListener('click', () => dialogoRendirse.close());

    const confirmar = el('button', 'boton boton-principal', 'Sí, rendirme');
    confirmar.type = 'button';
    confirmar.addEventListener('click', () => {
      dialogoRendirse.close();
      alRendirse();
    });

    accionesDialogo.append(seguir, confirmar);
    cajaDialogo.append(tituloDialogo, textoDialogo, accionesDialogo);
    dialogoRendirse.append(cajaDialogo);

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const fuera = (e) => {
        const r = dialogoRendirse.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let presionoFuera = false;
      dialogoRendirse.addEventListener('pointerdown', (e) => {
        presionoFuera = fuera(e);
      });
      dialogoRendirse.addEventListener('pointerup', (e) => {
        if (presionoFuera && fuera(e)) dialogoRendirse.close();
      });
    }

    botonRendirse.addEventListener('click', () => {
      if (!finalMostrado && !dialogoRendirse.open) dialogoRendirse.showModal();
    });
    controlesBarra.append(botonRendirse);
  }

  barra.append(meta, controlesBarra);
  raiz.append(barra);
  if (dialogoRendirse) raiz.append(dialogoRendirse);

  const campo = el('section', 'arena');
  campo.setAttribute('aria-label', 'Campo de batalla');

  const crearLado = (lado) => {
    const propio = lado === miLado;
    const bloque = el('div', `lado ${propio ? 'lado-propio' : 'lado-rival'}`);
    const caja = el('div', 'caja');
    const entrenador = el('p', 'caja-entrenador', nombres[lado]);
    const nombre = el('p', 'caja-nombre');
    const tipos = el('p', 'caja-tipos');
    const vida = el('div', 'vida');
    const relleno = el('div', 'vida-relleno');
    vida.append(relleno);
    vida.setAttribute('role', 'meter');
    vida.setAttribute('aria-valuemin', '0');
    const vidaTexto = el('p', 'vida-texto');
    const pokebolas = el('ol', 'pokebolas');
    caja.append(entrenador, nombre, tipos, vida, vidaTexto, pokebolas);

    const escenario = el('div', 'escenario');
    const marca = el('span', 'escenario-marca');
    marca.setAttribute('aria-hidden', 'true');
    const sprite = el('img', 'sprite');
    escenario.append(marca, sprite);

    bloque.append(caja, escenario);
    return { bloque, propio, nombre, tipos, vida, relleno, vidaTexto, pokebolas, escenario, marca, sprite };
  };

  const lados = [];
  lados[miLado] = crearLado(miLado);
  lados[suLado] = crearLado(suLado);
  campo.append(lados[suLado].bloque, lados[miLado].bloque);

  const panel = el('section', 'panel');
  panel.setAttribute('aria-label', 'Tus acciones');
  const pregunta = el('h2', 'pregunta');
  const ataques = el('div', 'ataques');
  const tituloCambios = el('h3', 'panel-subtitulo', 'Cambiar de Pokémon');
  const cambios = el('div', 'cambios');
  panel.append(pregunta, ataques, tituloCambios, cambios);

  const registro = el('section', 'registro');
  registro.setAttribute('aria-label', 'Lo que va pasando');
  const tituloRegistro = el('h2', 'panel-subtitulo', 'Lo que va pasando');
  const lista = el('ol', 'registro-lista');
  lista.setAttribute('aria-live', 'polite');
  registro.append(tituloRegistro, lista);

  raiz.append(campo, panel, registro);
  contenedor.replaceChildren(raiz);

  // ---------- Pintar ----------
  const quien = (lado) => (lado === miLado ? '' : ' del rival');

  function pintarVida(lado, pokemon) {
    const l = lados[lado];
    const porcentaje = (pokemon.hpActual / pokemon.stats.hp) * 100;
    l.relleno.style.width = `${porcentaje}%`;
    l.relleno.dataset.nivel = porcentaje > 50 ? 'alto' : porcentaje > 20 ? 'medio' : 'bajo';
    l.vida.setAttribute('aria-label', `PS de ${nombreBonito(pokemon.nombre)}`);
    l.vida.setAttribute('aria-valuemax', String(pokemon.stats.hp));
    l.vida.setAttribute('aria-valuenow', String(pokemon.hpActual));
    l.vidaTexto.textContent = l.propio
      ? `${pokemon.hpActual} / ${pokemon.stats.hp} PS`
      : `${Math.ceil(porcentaje)} % de PS`;
  }

  function pintarPokebolas(lado, estado) {
    const equipo = estado.equipos[lado];
    const enPie = equipo.filter((p) => p.hpActual > 0).length;
    lados[lado].pokebolas.setAttribute('aria-label', `${enPie} de ${equipo.length} Pokémon en pie`);
    lados[lado].pokebolas.replaceChildren(
      ...equipo.map((p) => el('li', p.hpActual > 0 ? '' : 'caido')),
    );
  }

  function pintarLado(lado, estado, animacion = '') {
    const l = lados[lado];
    const pokemon = activo(estado, lado);
    l.escenario.className = `escenario tipo-${pokemon.tipos[0]}`;
    l.marca.textContent = String(pokemon.id).padStart(3, '0');
    l.sprite.className = 'sprite';
    l.sprite.src = l.propio ? pokemon.spriteEspalda : pokemon.sprite;
    l.sprite.alt = `${nombreBonito(pokemon.nombre)}${quien(lado)}`;
    l.nombre.replaceChildren(
      document.createTextNode(nombreBonito(pokemon.nombre)),
      el('span', 'caja-nivel', `Nv. ${pokemon.nivel}`),
    );
    l.tipos.replaceChildren(...pokemon.tipos.map(crearChipTipo));
    pintarVida(lado, pokemon);
    pintarPokebolas(lado, estado);
    if (animacion) animar(l.sprite, animacion);
  }

  function animar(nodo, clase) {
    nodo.classList.remove(clase);
    void nodo.offsetWidth; // reinicia la animación si se repite
    nodo.classList.add(clase);
  }

  let bloqueado = false;

  function pintarControles(estado) {
    const mio = activo(estado, miLado);
    const rival = activo(estado, suLado);
    pregunta.textContent = `¿Qué hará ${nombreBonito(mio.nombre)}?`;

    ataques.replaceChildren(
      ...mio.ataques.map((ataque, indice) => {
        const boton = el('button', `ataque tipo-${ataque.tipo}`);
        boton.type = 'button';
        boton.disabled = bloqueado;
        const efecto = textoEfectividad(efectividad(ataque.tipo, rival.tipos));
        const extraPropio = etiquetaEfectoPropio(ataque);
        const detalleTexto = `${nombreTipo(ataque.tipo)}, poder ${ataque.poder}${extraPropio ? ` · ${extraPropio}` : ''}`;
        boton.append(
          el('span', 'ataque-nombre', ataque.nombre),
          el('span', 'ataque-detalle', detalleTexto),
        );
        if (indice < 4) boton.title = `Atajo: tecla ${indice + 1}`;
        if (efecto) boton.append(el('span', 'ataque-efecto', efecto));
        boton.addEventListener('click', () => alElegir({ tipo: 'atacar', indice }));
        return boton;
      }),
    );

    cambios.replaceChildren(
      ...estado.equipos[miLado].map((pokemon, indice) => {
        const enCombate = indice === estado.activos[miLado];
        const boton = el('button', 'cambio');
        boton.type = 'button';
        boton.disabled = bloqueado || enCombate || pokemon.hpActual <= 0;
        if (enCombate) boton.setAttribute('aria-current', 'true');
        const imagen = el('img');
        imagen.src = mini(pokemon.id);
        imagen.alt = '';
        imagen.width = 56;
        imagen.height = 56;
        const barraVida = el('span', 'mini-vida');
        const relleno = el('span');
        relleno.style.width = `${(pokemon.hpActual / pokemon.stats.hp) * 100}%`;
        barraVida.append(relleno);
        const estadoTexto = pokemon.hpActual <= 0 ? 'debilitado' : enCombate ? 'en combate' : `${pokemon.hpActual} PS`;
        boton.setAttribute('aria-label', `${nombreBonito(pokemon.nombre)}, ${estadoTexto}`);
        boton.title = `${nombreBonito(pokemon.nombre)} (${pokemon.hpActual}/${pokemon.stats.hp} PS) · ${pokemon.ataques.map((a) => a.nombre).join(', ')}`;
        boton.append(imagen, el('span', 'cambio-nombre', nombreBonito(pokemon.nombre)), barraVida);
        boton.addEventListener('click', () => alElegir({ tipo: 'cambiar', indice }));
        return boton;
      }),
    );
  }

  let ultimoEstado = null;

  function pintar(estado) {
    ultimoEstado = estado;
    indicadorTurno.textContent = `Turno ${estado.turno}`;
    pintarLado(miLado, estado);
    pintarLado(suLado, estado);
    pintarControles(estado);
  }

  function bloquear(valor) {
    bloqueado = valor;
    panel.classList.toggle('esperando', valor);
    if (ultimoEstado) pintarControles(ultimoEstado);
  }

  // El registro va por turnos: el turno más reciente arriba y, dentro de cada uno, en orden
  let grupoActual = null;

  function nuevoGrupo(titulo) {
    const grupo = el('li', 'registro-grupo');
    if (titulo) grupo.append(el('h3', 'registro-turno', titulo));
    grupoActual = el('ol', 'registro-eventos');
    grupo.append(grupoActual);
    lista.prepend(grupo);
  }

  function escribir(texto, clase = '') {
    if (!grupoActual) nuevoGrupo('');
    grupoActual.append(el('li', clase, texto));
  }

  // ---------- Reproducir un turno ----------
  async function reproducir(anterior, nuevo) {
    const vista = structuredClone(anterior);
    const nombreDe = (lado, indice) => nombreBonito(vista.equipos[lado][indice].nombre);
    nuevoGrupo(`Turno ${anterior.turno}`);

    for (const evento of nuevo.eventos) {
      const { lado } = evento;
      switch (evento.tipo) {
        case 'cambio': {
          const antes = activo(vista, lado).nombre;
          vista.activos[lado] = evento.indice;
          pintarLado(lado, vista, 'entra');
          escribir(
            lado === miLado
              ? `¡Vuelve, ${nombreBonito(antes)}! ¡Adelante, ${nombreDe(lado, evento.indice)}!`
              : `El rival retira a ${nombreBonito(antes)} y saca a ${nombreDe(lado, evento.indice)}.`,
          );
          break;
        }
        case 'ataque': {
          const otro = 1 - lado;
          animar(lados[lado].sprite, 'golpea');
          await esperar(pausaActual() / 3);
          const defensor = vista.equipos[otro][evento.objetivo];
          defensor.hpActual = evento.hpRestante;
          if (evento.danio > 0) animar(lados[otro].sprite, 'recibe');
          pintarVida(otro, defensor);
          const danioTexto = evento.danio > 0 ? ` (-${evento.danio} PS)` : '';
          let texto = `${nombreDe(lado, evento.indice)}${quien(lado)} usó ${evento.ataque.nombre}${danioTexto}.`;
          if (evento.multiplicador === 0) texto += ` No afecta a ${nombreBonito(defensor.nombre)}…`;
          else if (evento.multiplicador >= 2) texto += ' ¡Es súper eficaz!';
          else if (evento.multiplicador < 1) texto += ' No es muy eficaz…';
          if (evento.critico) texto += ' ¡Golpe crítico!';
          escribir(texto);
          break;
        }
        case 'autodanio': {
          const propio = vista.equipos[lado][evento.indice];
          propio.hpActual = evento.hpRestante;
          animar(lados[lado].sprite, 'recibe');
          pintarVida(lado, propio);
          escribir(
            evento.sacrificio
              ? `${nombreDe(lado, evento.indice)}${quien(lado)} se debilitó al usar ${evento.ataque.nombre} (-${evento.danio} PS).`
              : `${nombreDe(lado, evento.indice)}${quien(lado)} recibió daño de retroceso (-${evento.danio} PS).`,
          );
          break;
        }
        case 'debilitado':
          vista.equipos[lado][evento.indice].hpActual = 0;
          animar(lados[lado].sprite, 'cae');
          pintarPokebolas(lado, vista);
          escribir(`¡${nombreDe(lado, evento.indice)}${quien(lado)} se debilitó!`, 'registro-fuerte');
          break;
        case 'entra':
          vista.activos[lado] = evento.indice;
          pintarLado(lado, vista, 'entra');
          escribir(
            lado === miLado
              ? `¡Adelante, ${nombreDe(lado, evento.indice)}!`
              : `El rival saca a ${nombreDe(lado, evento.indice)}.`,
          );
          break;
        case 'fin':
          escribir(evento.ganador === miLado ? '¡Ganaste la batalla!' : 'Perdiste la batalla.', 'registro-fuerte');
          break;
      }
      await esperar(pausaActual());
    }
    pintar(nuevo);
  }

  const alPresionarTecla = (evento) => {
    if (finalMostrado || bloqueado || dialogoRendirse?.open) return;
    if (evento.metaKey || evento.ctrlKey || evento.altKey) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '')) return;
    if (!['1', '2', '3', '4'].includes(evento.key)) return;
    const indice = Number(evento.key) - 1;
    const mio = ultimoEstado ? activo(ultimoEstado, miLado) : null;
    if (mio && indice < mio.ataques.length) alElegir({ tipo: 'atacar', indice });
  };
  document.addEventListener('keydown', alPresionarTecla);

  // ---------- Final ----------
  /**
   * @param {{ titulo:string, texto:string, resumen?:string[], acciones: {texto:string, href?:string, alHacer?:() => void}[] }} final
   */
  function mostrarFinal({ titulo, texto, resumen = [], acciones = [] }) {
    finalMostrado = true;
    document.removeEventListener('keydown', alPresionarTecla);
    if (botonRendirse) botonRendirse.disabled = true;
    if (dialogoRendirse?.open) dialogoRendirse.close();

    const capa = el('div', 'final');
    const caja = el('div', 'final-caja');
    const encabezado = el('h2', 'final-titulo', titulo);
    encabezado.tabIndex = -1;
    const botones = el('div', 'final-acciones');
    acciones.forEach((accion, i) => {
      const nodo = accion.href ? el('a', 'boton', accion.texto) : el('button', 'boton', accion.texto);
      if (accion.href) nodo.href = accion.href;
      else {
        nodo.type = 'button';
        nodo.addEventListener('click', accion.alHacer);
      }
      if (i === 0) nodo.classList.add('boton-principal');
      botones.append(nodo);
    });
    caja.append(encabezado, el('p', '', texto));
    if (resumen.length) {
      const listaResumen = el('ul', 'final-resumen');
      for (const dato of resumen) listaResumen.append(el('li', 'chip', dato));
      caja.append(listaResumen);
    }
    caja.append(botones);
    capa.append(caja);
    campo.append(capa);
    panel.hidden = true;
    encabezado.focus();
  }

  return { pintar, reproducir, bloquear, escribir, mostrarFinal };
}
