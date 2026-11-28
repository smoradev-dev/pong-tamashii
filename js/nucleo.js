// Núcleo: lienzo, constantes, utilidades, opciones guardadas y estado global del juego.
// Subir VERSION (y el ?v= de index.html) en cada publicación: así el navegador no usa archivos viejos.
const VERSION = '1.7';
const cv = document.getElementById('c'), x = cv.getContext('2d');
const W = 800, H = 400, PW = 14, PH = 80, BS = 14, M = 30, M2 = 170, SPEED = 7, META = 5;
// Posición x de cada paleta: 0 y 2 = equipo izquierdo (atrás, adelante); 1 y 3 = equipo derecho.
const PX = [M, W - M - PW, M2, W - M2 - PW];
const now = () => performance.now();
const rnd = (a, c) => a + Math.random() * (c - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

const leerLS = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? def; } catch (e) { return def; } };
const guardarLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ---------- Opciones (se guardan en el navegador) ---------- */
const TECLAS_DEF = [{ arriba: 'w', abajo: 's', especial: ' ' }, { arriba: 'arrowup', abajo: 'arrowdown', especial: 'arrowleft' }];
const OPC = Object.assign({ vol: 6, suave: false, rpgVs: true, teclas: null }, leerLS('pong_opciones', {}));
const tecValida = t => Array.isArray(t) && t.length === 2 && t.every(e => e && typeof e.arriba === 'string' && typeof e.abajo === 'string');
if (!tecValida(OPC.teclas)) OPC.teclas = TECLAS_DEF.map(t => ({ ...t }));
OPC.teclas.forEach((t, i) => { if (typeof t.especial !== 'string') t.especial = TECLAS_DEF[i].especial; });   // opciones guardadas antes del Golpe de Ki
// v1.7: el Golpe de Ki de J1 pasa de D a Espacio (solo si no lo habías cambiado tú).
if (!OPC.migr) { if (OPC.teclas[0].especial === 'd') OPC.teclas[0].especial = ' '; OPC.migr = 1; }
if (!(OPC.vol >= 0 && OPC.vol <= 10)) OPC.vol = 6;
const TECLAS = OPC.teclas;
const guardarOpciones = () => guardarLS('pong_opciones', OPC);

/* ---------- Monedas ficticias de la ruleta ---------- */
let monedas = leerLS('pong_monedas', [100, 100]);
if (!Array.isArray(monedas) || monedas.length !== 2 || !monedas.every(n => Number.isFinite(n))) monedas = [100, 100];
const guardar = () => guardarLS('pong_monedas', monedas);

/* ---------- Estado ---------- */
const S = {
  pant: 'menu', modo: 'versus', cap: 0, sk: [0, 1, 2, 3], s: [0, 0], acc: 0, flash: 0, impacto: 0, sq: [0, 0, 0, 0], ang: 0, ult: 0,
  tipeo: 0, texto: '', ganador: 0, perdedor: 1, f: 0, cine: false, zoom: 0, cx: W / 2, cy: H / 2, kt: 0, destruido: -1,
  items: [], spawn: 0,
  espera: 0, sigDir: 1,   // cuenta regresiva (en pasos de 1/60 s) antes del siguiente saque
  // Menús: cursor del menú principal, de opciones y de pausa.
  menuSel: 0, opSel: 0, redSel: 0, skFila: 0, pjSel: 0, pjJug: 0, pjMsg: '', tactil: false,
  // RPG: barra de Ki (0..100) y golpe especial armado de cada paleta.
  ki: [0, 0, 0, 0], armado: [false, false, false, false], fuegoHasta: 0,
  // Progreso: golpes seguidos del punto actual y datos de la clasificatoria.
  rally: 0, rival: null, clasif: null, buscT: 0, pausa: false, pausaSel: 0, pausaT0: 0, volverDe: 'menu', pantPrevia: 'jugando', esperandoTecla: null,
  rul: { ang: 0, vel: 0, girando: false, apuesta: 10, eleccion: null, res: null, msg: '', enJuego: 0, segPrev: -1 },
};
const keys = {}, p = [0, 0, 0, 0].map(() => H / 2 - PH / 2), activo = [true, true, false, false];
const ef = { gigante: [0, 0, 0, 0], encoger: [0, 0, 0, 0], congelar: [0, 0, 0, 0], turbo: 0, escudo: [false, false] };
// Entradas virtuales de J1/J2 que vienen de mandos y pantallas táctiles.
const virt = [{ up: false, down: false }, { up: false, down: false }];
const nuevoPetalo = ini => ({ x: rnd(0, W + 100), y: ini ? rnd(0, H) : -10, vx: rnd(-1.2, -0.3), vy: rnd(0.4, 1.2), r: rnd(0, 6), vr: rnd(-0.05, 0.05), s: rnd(3, 6) });
const petalos = Array.from({ length: 40 }, () => nuevoPetalo(true));
const PANTALLA = new Set(['corte', 'kanji']);
let b, trail = [], parts = [], efectos = [], shake = 0;

// Red LAN: el anfitrión simula; cada cliente mueve su propia paleta y predice la pelota.
const R = { ws: null, slot: -1, host: -1, jug: [null, null, null, null], cola: [], msg: '', yEnv: -1, rtt: 0 };
const entradas = [{}, {}, {}, {}];
const online = () => S.modo === 'lan';
const soyHost = () => online() && R.slot >= 0 && R.slot === R.host;

const setTexto = s => { S.texto = s; S.tipeo = 0; };
const equipo = L => [0, 1, 2, 3].filter(j => j % 2 === L && activo[j]);
const setActivo = a => a.forEach((v, i) => activo[i] = v);
