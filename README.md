# PONG 魂 — Tamashii Edition

Pong con estética anime para 1 a 4 jugadores, hecho con HTML5 Canvas y JavaScript puro (sin librerías).

**Jugar en línea:** https://smoradev-dev.github.io/pong-tamashii/

## Modos

| Modo | Jugadores | Dónde funciona |
|---|---|---|
| Historia | 1 contra 5 rivales con IA | GitHub Pages o local |
| 2 jugadores | 2 en el mismo teclado, pantalla táctil o con mandos | GitHub Pages o local |
| LAN / internet | hasta 4 (2 contra 2), cada uno en su dispositivo | necesita `servidor.js` |
| Ruleta | 2, con monedas ficticias | GitHub Pages o local |

## Controles

- **Teclado:** J1 `W`/`S`, J2 `↑`/`↓` (se pueden cambiar en Opciones). `Esc` o `P` pausa.
- **Pantalla táctil o ratón:** arrastra el dedo en tu mitad del campo.
- **Mando:** palanca o cruceta para moverte, `A` aceptar, `B` volver, `Start` pausa, `Y` cambiar skin.
- **Menús:** `↑`/`↓` y `Enter`, o los botones debajo del juego.

## Jugar en LAN o por internet

GitHub Pages solo sirve archivos, así que el multijugador en red necesita un servidor:

```bash
node servidor.js
```

Muestra las direcciones para abrir desde otros dispositivos de la misma red. El primero que entra es el anfitrión; conviene que abra `http://localhost:8081` en el equipo del servidor.

Para jugar entre redes distintas, abre un túnel de Cloudflare (no requiere cuenta):

```bash
cloudflared tunnel --url http://localhost:8081
```

Comparte el enlace `https://….trycloudflare.com` que aparece. También se puede jugar desde GitHub Pages añadiendo el túnel a la dirección:
`https://smoradev-dev.github.io/pong-tamashii/?servidor=….trycloudflare.com`

## Estructura

```
index.html        página y orden de carga de los scripts
estilos.css       estilos y escalado a la pantalla
servidor.js       servidor HTTP + WebSocket para el modo LAN (Node.js, sin dependencias)
js/nucleo.js      constantes, estado, opciones guardadas
js/sonido.js      sonido sintetizado con Web Audio
js/skins.js       texturas de paletas y pelotas
js/contenido.js   poderes y capítulos de la historia
js/efectos.js     partículas, efectos de gol, traducciones
js/fisica.js      reglas, pelota, paletas, IA
js/red.js         modo LAN: estado, predicción, ping
js/ruleta.js      ruleta de monedas ficticias
js/controles.js   teclado, menús, pausa, opciones, táctil, mandos
js/dibujo.js      todo lo que se dibuja en pantalla
js/main.js        bucle a 60 pasos por segundo fijos
```

## Notas

- Las skins son homenajes a Tron, Snake, Tetris, Pac-Man, Arkanoid y Space Invaders: solo imitan colores y formas, no usan imágenes de esos juegos. Esos nombres pertenecen a sus dueños.
- Las monedas de la ruleta son ficticias y se guardan solo en tu navegador.
- La opción **Efectos suaves** reduce destellos y sacudidas de pantalla.
