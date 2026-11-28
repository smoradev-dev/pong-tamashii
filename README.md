# PONG 魂 — Tamashii Edition

Pong con estética anime para 1 a 4 jugadores, hecho con HTML5 Canvas y JavaScript puro (sin librerías).

**Jugar en línea:** https://smoradev-dev.github.io/pong-tamashii/

## Menú

El menú principal tiene tres secciones:

| Sección | Contenido |
|---|---|
| **Historia** (un jugador) | Modo historia (5 rivales con IA) · Clasificatoria · Blitz · Mejorar personaje · Ruleta |
| **Multijugador** | 2 jugadores (mismo teclado, táctil o mandos) · En red (hasta 4, 2 contra 2) |
| **Opciones** | Ajustes (volumen, efectos suaves, teclas) · Skins |

Todo funciona desde GitHub Pages; el modo en red usa salas con código (ver abajo) o `servidor.js`.

## Progreso (para volver a jugar)

- **Clasificatoria:** partidas cortas (a 3 puntos) contra rivales de tu rating. Ganar o perder cambia tu **TR** según la dificultad del rival, y subes o bajas de rango: D, D+, C-, C, C+, B-, B, B+, A-, A, A+, S-, S, S+, SS y X. Al terminar, Enter busca otra partida al instante.
- **Blitz:** 2 minutos para hacer la mayor puntuación. Cada golpe tuyo da puntos y sube el combo (x1,5 cada 5 golpes); cada gol vale más. Cada 3 goles sube el nivel: la pelota y el rival van más rápido. Recibir un gol corta el combo. `R` reinicia al instante.
- **Pelota que se acelera:** en Clasificatoria y Blitz cada golpe acelera más la pelota (7 %) y, aunque nadie la toque, acelera un 4 % cada 2 segundos. El indicador `VEL` muestra la velocidad.
- **Retos diarios:** 3 retos nuevos cada día (ganar partidas, anotar goles, usar Golpes de Ki, lograr un rally…). Cada uno da 60 monedas y 50 XP; completar los 3 da 100 monedas más.
- **Rally:** cada golpe seguido suma; desde 10 golpes cada golpe da XP extra. El rally más largo queda como récord personal.
- **Revancha:** al terminar una partida de 2 jugadores, Enter empieza otra al instante.

## Controles

- **Menús:** clic con el ratón, tocando la pantalla, `↑`/`↓` + `Enter`, o con el mando.
- **Teclado:** J1 `W`/`S`, J2 `↑`/`↓`; Golpe de Ki (y romper el hielo): J1 `Espacio`, J2 `←` (todo se puede cambiar en Opciones). `Esc` o `P` pausa.
- **Pantalla táctil o ratón:** arrastra el dedo en tu mitad del campo; botón 気 para el Golpe de Ki y botón de pausa arriba a la derecha.
- **Mando:** palanca o cruceta para moverte, `X` Golpe de Ki, `A` aceptar, `B` volver, `Start` pausa.

## Personaje (RPG)

Cada jugador (J1 y J2 de cada dispositivo) tiene **nivel**, **experiencia** y **puntos de habilidad**, que se guardan en el navegador.

- **Experiencia:** golpear la pelota (+2), recoger un poder (+5), anotar (+10), ganar (+60) o perder (+25) una partida, y superar capítulos de la historia (+80 o más).
- **Cada nivel da 1 punto** para mejorar 5 estadísticas (máximo 5 cada una). También se puede **entrenar** pagando 150 monedas por punto, y **reiniciar** los puntos gratis.

| Estadística | Efecto por nivel |
|---|---|
| 力 Fuerza | la pelota sale más rápido de tu paleta (+1,5 %) y sube su velocidad máxima |
| 速 Agilidad | tu paleta se mueve más rápido (+7 %) |
| 守 Defensa | tu paleta es más alta (+6 %) |
| 気 Espíritu | tus poderes duran más (+12 %) y el Ki se carga más rápido |
| 運 Suerte | más monedas (+15 %) y más experiencia (+10 %) |

- **Las mejoras solo cuentan en el modo historia.** En Clasificatoria, Blitz, 2 jugadores y en red todos juegan parejos (sin estadísticas y con Golpe de Ki). La experiencia sí se gana en todos los modos.
- **必殺技 Golpe de Ki** (en la historia, desde el nivel 3): cada golpe llena la barra de Ki junto a tu paleta. Con la barra llena, pulsa `Espacio` y tu siguiente golpe dispara la pelota a gran velocidad. Los rivales también lo usan.
- **Romper el hielo:** si te congelan, pulsa `Espacio`. Con media barra de Ki o más, el hielo se rompe al instante (gasta 50 de Ki); si no, cada pulsación quita 0,35 s de hielo.
- Los rivales de la historia tienen nivel 1, 4, 8, 12 y 16.

## Jugar en red (sala con código)

1. El anfitrión entra a **En red → Crear sala** y recibe un código de 4 caracteres (por ejemplo `K7QX`).
2. Los demás entran a **En red → Unirse con código** y lo escriben, o abren el enlace que el anfitrión copia con el botón **Copiar enlace** (`…/pong-tamashii/?sala=K7QX`).

La conexión es **directa entre navegadores** (WebRTC con [PeerJS](https://peerjs.com)): no hace falta servidor propio y el lag es el mínimo. PeerJS solo se usa para que los navegadores se encuentren al inicio.

Algunas redes (universidades, empresas) bloquean la conexión directa. Para esos casos hay un **servidor de respaldo** en Cloudflare Workers: si la conexión directa no abre en 9 segundos, el juego entra a la misma sala por el respaldo automáticamente. En la sala se ve cómo está conectado cada jugador (`conexión directa` o `conexión respaldo`).

### Activar el servidor de respaldo (una sola vez)

Necesita una cuenta gratuita de Cloudflare y Node.js:

```bash
cd relay
npx wrangler login     # abre el navegador para iniciar sesión en Cloudflare
npx wrangler deploy    # publica el Worker y muestra su dirección
```

Copia la dirección que muestra (`https://pong-tamashii-relay.TU-CUENTA.workers.dev`), cámbiale `https` por `wss` y ponla en `RELAY_DEF`, al inicio de `js/red.js`. Para probar otro servidor sin cambiar el código: `?relay=wss://…`.

## Servidor propio en la red local (opcional)

```bash
node servidor.js
```

Muestra las direcciones para abrir desde otros dispositivos de la misma red; en el juego se elige **En red → Servidor de esta red**. Para jugar entre redes distintas con este servidor, se puede abrir un túnel de Cloudflare (`cloudflared tunnel --url http://localhost:8081`) y compartir el enlace `https://….trycloudflare.com`.

## Estructura

```
index.html        página y orden de carga de los scripts
estilos.css       estilos y escalado a la pantalla
servidor.js       servidor HTTP + WebSocket para jugar en la red local (Node.js, sin dependencias)
relay/            servidor de respaldo para Cloudflare Workers (worker.js + wrangler.toml)
js/nucleo.js      constantes, estado, opciones guardadas
js/sonido.js      sonido sintetizado con Web Audio
js/skins.js       texturas de paletas y pelotas
js/contenido.js   poderes y capítulos de la historia
js/rpg.js         perfiles, niveles, estadísticas, Golpe de Ki y pantalla Personaje
js/progreso.js    clasificatoria con rangos, retos diarios, rally y récords
js/efectos.js     partículas, efectos de gol, traducciones
js/fisica.js      reglas, pelota, paletas, IA
js/red.js         juego en red: salas con código, conexión directa, respaldo, predicción, ping
js/ruleta.js      ruleta de monedas ficticias
js/controles.js   teclado, ratón, táctil, mandos, pausa y opciones
js/dibujo.js      campo de juego: fondo, paletas, pelota, efectos, HUD
js/interfaz.js    menús y pantallas clicables (menú, skins, opciones, sala…)
js/main.js        bucle a 60 pasos por segundo fijos
```

## Notas

- Las skins son homenajes a Tron, Snake, Tetris, Pac-Man, Arkanoid y Space Invaders: solo imitan colores y formas, no usan imágenes de esos juegos. Esos nombres pertenecen a sus dueños.
- Las monedas de la ruleta son ficticias y se guardan solo en tu navegador.
- La opción **Efectos suaves** reduce destellos y sacudidas de pantalla.
