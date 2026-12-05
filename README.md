# PokémonPlus
### El mejor juego

Catálogo de los **151 Pokémon de la primera generación**, seccionado por tipos, con ficha de cada
uno, y un **minijuego de combates por turnos**: armas tu equipo de 6, pones tu nombre y peleas
contra un entrenador virtual (3 dificultades) o contra otra persona en línea.

Proyecto de aula **Desarrollo Web 1 — PA3-4 (API REST)**, Universidad Nacional de Colombia.
Equipo: **Yhank** y **Samu**.

- Sitio publicado: https://pokemon-plus-neon.vercel.app *(se actualiza solo con cada push a `main`)*
- Repositorio: https://github.com/YHANJARAMILLOD/PokemonPlus

---

## Cómo ejecutarlo

Es un sitio estático con JavaScript Vanilla y módulos ES: no hay que instalar nada, pero **hay que
abrirlo con un servidor** (los `import` no funcionan abriendo el archivo con doble clic).

- VS Code: clic derecho en `index.html` → **Open with Live Server**, o
- Terminal, desde la carpeta del proyecto:

```bash
npx serve .
```

y abrir la dirección que muestra (normalmente http://localhost:3000).

## APIs utilizadas

| API | Para qué | Peticiones |
|---|---|---|
| [PokeAPI](https://pokeapi.co) ([GitHub](https://github.com/PokeAPI/)) | Datos de los Pokémon | `GET /api/v2/pokemon?limit=20&offset=N` (paginación, tope 151) · `GET /api/v2/type/{tipo}` (filtro por tipo) · `GET /api/v2/pokemon/{id}` (tipos, stats, altura, peso) · `GET /api/v2/pokemon-species/{id}` (descripción en español, generación) |
| [PokeAPI sprites](https://pokeapi.co/docs/v2#sprites) | Imágenes | `.../sprites/pokemon/other/official-artwork/{id}.png` (tarjetas y ficha) · `.../other/showdown/{id}.gif` y `.../other/showdown/back/{id}.gif` (batalla) |
| Firebase Realtime Database + Auth anónima | Modo online: jugadores en línea, emparejamiento y salas | SDK web por CDN (gstatic) |

Todas las peticiones a PokeAPI usan `fetch()` con `async/await` y están en `js/api/pokeapi.js`.
El "año de publicación" de cada tarjeta es el de la generación: **Gen I → 1996** (Pokémon Rojo y Verde).

**Tipos:** se usan los tipos actuales que devuelve PokeAPI, así que aparecen 17 filas (incluye Hada y
Acero, que no existían en 1996: hoy Clefairy es Hada y Magnemite es Eléctrico/Acero).

## Cómo funciona el catálogo

- **Los 151 en orden:** fila paginada con la API (`/pokemon?limit=6&offset=N`, 26 páginas).
- **Una fila por tipo:** cada una con su propia paginación, a partir de `/type/{tipo}` (17 peticiones en paralelo con `Promise.all`).
- **Barra de tipos** fija arriba para saltar a cada fila, con cuántos Pokémon tiene cada tipo.
- **Buscador** por nombre o número (`pika`, `25`, `#025`).
- **Ficha** en una ventana sobre el catálogo (`<dialog>`): descripción en español, altura, peso, estadísticas base, versión shiny y grito. Deja `?id=25` en la URL para compartirla; ← y → pasan al anterior y al siguiente. También existe como página aparte en `pages/pokemon.html?id=25`.
- Diseño: cada carta toma el color de su tipo principal y muestra detrás el número de la Pokédex en grande; fuente Archivo (Google Fonts).

## Estructura del proyecto

```
PokemonPlus/
├── index.html                 # Catálogo (entrada principal)
├── pages/
│   ├── pokemon.html           # Ficha de un Pokémon (?id=25)
│   ├── equipo.html            # Nombre + elegir 6 Pokémon
│   ├── lobby.html             # Modo CPU (3 dificultades) u online
│   └── batalla.html           # Combate (?modo=cpu&dificultad=... | ?modo=online&sala=...)
├── css/
│   ├── base.css               # Fuente, colores, colores por tipo, barra superior (compartido)
│   ├── componentes.css        # Tarjeta, chips, botones, paginación, barras, filas
│   ├── catalogo.css           # Portada, buscador, barra de tipos, ficha
│   ├── batalla.css            # Arena, PS, ataques, registro
│   └── juego.css              # Equipo y lobby
├── js/
│   ├── api/
│   │   ├── pokeapi.js         # Todas las peticiones GET (fetch + async/await)
│   │   └── sprites.js         # URLs de imágenes
│   ├── components/            # Piezas reutilizables creadas con el DOM
│   │   ├── card.js            # Tarjeta: imagen, nombre, año
│   │   ├── pagination.js      # Paginación
│   │   ├── typeFilter.js      # Botones por tipo
│   │   ├── statBar.js         # Barra de stat / PS
│   │   ├── typeRow.js         # Fila del catálogo con su paginación
│   │   ├── pokemonDetail.js   # Contenido de la ficha (shiny, grito, stats)
│   │   ├── fichaModal.js      # Ventana de la ficha sobre el catálogo
│   │   ├── arena.js           # Pantalla de batalla (sirve para CPU y online)
│   │   └── teamSlot.js        # Casilla del equipo
│   ├── pages/                 # Un controlador por página HTML
│   │   └── catalogo.js  detalle.js  equipo.js  lobby.js  batalla.js
│   ├── game/                  # Lógica del combate (funciones puras)
│   │   ├── tipos.js           # Tabla de efectividad
│   │   ├── ataques.js         # 2 ataques por Pokémon según su tipo
│   │   ├── danio.js           # Fórmula de daño
│   │   ├── motor.js           # crearBatalla / resolverTurno / hayGanador / crearAleatorio
│   │   └── ia.js              # Entrenador virtual y dificultades
│   ├── online/                # Firebase
│   │   ├── firebase-config.js # Claves web del proyecto Firebase
│   │   ├── firebase.js        # Inicialización + login anónimo
│   │   ├── presencia.js       # Jugadores en línea
│   │   ├── matchmaking.js     # Cola de búsqueda de partida
│   │   └── sala.js            # Salas por código y turnos en línea
│   └── utils/
│       ├── dom.js             # Ayudas del DOM
│       └── storage.js         # Nombre y equipo en localStorage
├── firebase/database.rules.json   # Reglas de seguridad de la base de datos
└── docs/                      # Capturas y video para la entrega
```

Cada archivo empieza con un comentario que dice **quién es el dueño**, qué hace y las funciones que
exporta. Lo que falta está marcado con `TODO (Yhank)` o `TODO (Samu)`.

---

## Plan del MVP (1 hora) y reparto

**Prioridad si el tiempo no alcanza:** catálogo + paginación + ficha (es lo que se califica) →
batalla contra CPU → modo online.

| Minutos | Yhank — catálogo y combate | Samu — base de datos y online |
|---|---|---|
| 0–5 | Juntos: clonar, leer este README, confirmar el contrato de abajo | ← |
| 5–25 | Catálogo con paginación | Proyecto Firebase y conexión |
| 25–40 | Filtro por tipos + ficha | Armar equipo + lobby |
| 40–50 | Motor de combate + IA + batalla vs CPU | Presencia, emparejamiento, salas y batalla online |
| 50–60 | Integrar y probar | Capturas, video, README final |

### Yhank
- [x] `js/api/pokeapi.js`: `obtenerPaginaGen1`, `obtenerPorTipo`, `obtenerPokemon`, `obtenerEspecie`
- [x] `js/components/card.js`: tarjeta con imagen, nombre, número, tipos y año
- [x] `js/components/pagination.js`: ‹ 1 2 … 25 26 › con página activa
- [x] `js/pages/catalogo.js`: filas por tipo, buscador y ficha en `index.html`
- [x] `js/components/typeFilter.js`: botones de los 17 tipos + "Los 151"
- [x] `js/pages/detalle.js` + `js/components/statBar.js`: ficha (ventana y `pages/pokemon.html`), shiny y grito
- [x] `js/game/tipos.js`, `ataques.js`, `danio.js`: tabla de los 17 tipos, ataques y fórmula
- [x] `js/game/motor.js`: `prepararPokemon`, `crearBatalla`, `resolverTurno`, `hayGanador`, `crearAleatorio`
- [x] `js/game/ia.js`: `equipoAleatorio`, `elegirAccion` (fácil / normal / difícil)
- [x] `js/pages/batalla.js` + `js/components/arena.js`: `iniciarCPU` (arena, ataques, cambios, registro y pantalla final)
- [x] `css/base.css` + `css/componentes.css` + `css/catalogo.css`: colores por tipo y diseño del catálogo

### Samu
- [ ] Crear proyecto en [Firebase](https://console.firebase.google.com): activar **Authentication → Anónimo** y **Realtime Database**
- [ ] Pegar las reglas de `firebase/database.rules.json` en Realtime Database → Reglas
- [ ] Registrar una app web y pegar la configuración en `js/online/firebase-config.js`
- [ ] Agregar el dominio de Vercel en Authentication → Configuración → Dominios autorizados
- [ ] `js/online/firebase.js`: descomentar los imports del CDN y hacer `conectar()` con login anónimo
- [ ] `js/utils/storage.js` + `js/components/teamSlot.js` + `js/pages/equipo.js`: nombre y 6 Pokémon. Reutiliza `crearTarjeta(p, { alHacerClic })`, `renderPaginacion`, `paginar` y `obtenerTiposDeTodos` para el color de las cartas (`equipo.html` ya carga `css/componentes.css`)
- [ ] `js/pages/lobby.js`: dos modos; CPU → `batalla.html?modo=cpu&dificultad=...`
- [ ] `js/online/presencia.js`: jugadores en línea con `onDisconnect`
- [ ] `js/online/matchmaking.js`: cola y emparejamiento con transacción
- [ ] `js/online/sala.js`: crear/unirse por código, enviar acciones, escuchar la sala
- [ ] `js/pages/batalla.js`: `iniciarOnline` usando `crearArena` y `resolverTurno` con `crearAleatorio(semilla)` (los pasos están en el comentario de la función)
- [ ] Capturas en `docs/capturas/`, video en `docs/video.md`, documento `.docx` de entrega

---

## Contrato compartido

**Entrenador** (localStorage, clave `pokemonplus:entrenador`):

```js
{ nombre: 'Ash', equipo: [25, 6, 9, 3, 143, 131] } // 6 ids entre 1 y 151
```

**Pokémon de combate** (lo crea `prepararPokemon(id, nivel)`):

```js
{
  id: 25, nombre: 'pikachu', tipos: ['electric'], nivel: 50,
  sprite: '...showdown/25.gif', spriteEspalda: '...showdown/back/25.gif',
  stats: { hp: 110, ataque: 75, defensa: 60, velocidad: 110 }, hpActual: 110,
  ataques: [{ nombre: 'Placaje', tipo: 'normal', poder: 40 }, { nombre: 'Rayo', tipo: 'electric', poder: 90 }]
}
```

**Acción de un turno:** `{ tipo: 'atacar', indice: 0 | 1 }` o `{ tipo: 'cambiar', indice: 0..5 }`

**Estado de la batalla:** `{ equipos: [A, B], activos: [0, 0], turno: 1, ganador: null | 0 | 1, eventos: [], log: [] }`

`eventos` trae lo que pasó en el último turno (`cambio`, `ataque`, `debilitado`, `entra`, `fin`) y `log` todos los
de la partida. El motor no escribe textos: `arena.js` convierte cada evento en mensaje y animación desde el punto de
vista de quien juega ("Pikachu usó Rayo" / "Pikachu del rival usó Rayo").

**Reglas del combate**
- Los cambios van primero; luego ataca el Pokémon más rápido.
- Daño = `((2·nivel/5 + 2) · poder · ataque/defensa) / 50 + 2` × STAB 1.5 × efectividad de tipo × crítico 1.5 (1/16) × aleatorio 0.85–1.
- Stats al nivel con la fórmula de los juegos; "ataque" es el mayor entre Ataque y At. especial y "defensa" el promedio de las dos defensas.
- Cada Pokémon tiene 2 ataques: uno por tipo, o uno de su tipo + Placaje si tiene uno solo.
- Si un Pokémon cae, entra el siguiente vivo; gana quien deje al rival sin Pokémon.
- `resolverTurno` recibe la función aleatoria: en línea los dos navegadores usan `crearAleatorio(semilla)` con la misma semilla de la sala y obtienen el mismo resultado (probado).

**Entrenador virtual** (equipo de 6 Pokémon aleatorios de la Gen I)

| Dificultad | Nivel rival | Cómo elige |
|---|---|---|
| Fácil | 45 | Ataque al azar |
| Normal | 50 | El ataque que más daño hace, el 70 % de las veces |
| Difícil | 55 | Siempre el que más daño hace, y cambia de Pokémon si lo van a dejar fuera de combate y tiene uno mejor en la banca |

En 400 partidas simuladas, un jugador que acierta el mejor ataque el 70 % de las veces gana el 91 % en Fácil,
el 50 % en Normal y el 19 % en Difícil.

Para probar la batalla sin pasar por el lobby: `pages/batalla.html?modo=cpu&dificultad=normal`. Si no hay equipo
guardado, al jugador le tocan 6 Pokémon al azar.

## Base de datos (Firebase Realtime Database) — responsable: Samu

```
/jugadores/{uid}   { nombre, equipo: [ids], estado: 'online'|'buscando'|'en_partida', sala?, ultimaConexion }
/cola/{uid}        { nombre, desde }
/salas/{codigo}    { host, invitado, estado: 'esperando'|'jugando'|'terminada',
                     equipos: { [uid]: [ids] }, turno, acciones: { [uid]: accion }, semilla, log }
```

- **En línea:** al entrar al lobby se escribe `/jugadores/{uid}` con `onDisconnect().remove()`.
- **Buscar partida:** se escribe en `/cola`; una transacción toma al primero que esté esperando, crea la sala y borra a los dos de la cola.
- **Sala por código:** el host crea `/salas/{codigo}` y comparte el código de 6 caracteres; el invitado se une con él.
- **Turnos:** cada jugador escribe su acción en `acciones`; cuando están las dos, ambos llaman a `resolverTurno` y se limpia para el siguiente turno.

Las claves web de Firebase son públicas por diseño; lo que protege los datos son las reglas.

## Cómo trabajamos con git

Cada uno toca **solo sus archivos** (ver dueños arriba), así no hay conflictos. Antes de empezar y
antes de cada push:

```bash
git pull --rebase
```

Commits pequeños con mensaje claro (`catálogo: paginación`, `online: salas por código`).
Cada push a `main` se publica solo en Vercel.

## Entregables de la tarea

- [ ] Código fuente completo (este repositorio, también en un `.zip`)
- [ ] Capturas de pantalla (`docs/capturas/`)
- [ ] README (este archivo)
- [ ] Video corto (`docs/video.md`)
- [ ] Documento de la evaluación en `.docx` y `.pdf` al correo del profesor, asunto `PA3-4: PokémonPlus`
