# PONG 魂 — Tamashii Edition

Pong con estética anime para 1 a 4 jugadores, hecho con HTML5 Canvas y JavaScript puro (sin librerías).

**Jugar en línea:** https://smoradev-dev.github.io/pong-tamashii/

## Modos

| Modo | Jugadores | Dónde funciona |
|---|---|---|
| Historia | 1 contra 5 rivales con IA | GitHub Pages o local |
| 2 jugadores | 2 en el mismo teclado, pantalla táctil o con mandos | GitHub Pages o local |
| En red | hasta 4 (2 contra 2), cada uno en su dispositivo | GitHub Pages (sala con código) o `servidor.js` |
| Ruleta | 2, con monedas ficticias | GitHub Pages o local |

## Controles

- **Teclado:** J1 `W`/`S`, J2 `↑`/`↓` (se pueden cambiar en Opciones). `Esc` o `P` pausa.
- **Pantalla táctil o ratón:** arrastra el dedo en tu mitad del campo.
- **Mando:** palanca o cruceta para moverte, `A` aceptar, `B` volver, `Start` pausa, `Y` cambiar skin.
- **Menús:** `↑`/`↓` y `Enter`, o los botones debajo del juego.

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
js/efectos.js     partículas, efectos de gol, traducciones
js/fisica.js      reglas, pelota, paletas, IA
js/red.js         juego en red: salas con código, conexión directa, respaldo, predicción, ping
js/ruleta.js      ruleta de monedas ficticias
js/controles.js   teclado, menús, pausa, opciones, táctil, mandos
js/dibujo.js      todo lo que se dibuja en pantalla
js/main.js        bucle a 60 pasos por segundo fijos
```

## Notas

- Las skins son homenajes a Tron, Snake, Tetris, Pac-Man, Arkanoid y Space Invaders: solo imitan colores y formas, no usan imágenes de esos juegos. Esos nombres pertenecen a sus dueños.
- Las monedas de la ruleta son ficticias y se guardan solo en tu navegador.
- La opción **Efectos suaves** reduce destellos y sacudidas de pantalla.
