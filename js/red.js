// Modo LAN / internet. El anfitrión simula la partida; cada cliente mueve su propia paleta
// al instante, predice la pelota entre actualizaciones y la corrige con cada estado recibido.

// Dirección del servidor WebSocket:
//  - Si la página la sirve servidor.js (LAN o túnel), se usa el mismo host.
//  - En GitHub Pages hay que indicar el túnel: ?servidor=mi-tunel.trycloudflare.com
function urlServidor() {
  if (typeof location === 'undefined') return null;
  const q = new URLSearchParams(location.search).get('servidor');
  if (q) {
    if (/^wss?:\/\//.test(q)) return q.replace(/\/+$/, '') + (q.endsWith('/ws') ? '' : '/ws');
    return 'wss://' + q.replace(/^https?:\/\//, '').replace(/\/.*$/, '') + '/ws';
  }
  if (!location.protocol.startsWith('http') || location.hostname.endsWith('github.io')) return null;
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
}

function conectar() {
  S.modo = 'lan'; S.pant = 'sala'; S.texto = ''; R.slot = -1; R.host = -1; R.jug = [null, null, null, null];
  const url = urlServidor();
  if (!url) { R.msg = 'Necesitas un servidor: ejecuta servidor.js o añade ?servidor=TU-TUNEL a la dirección'; return; }
  R.msg = 'Conectando...';
  let ws;
  try { ws = new WebSocket(url); } catch (e) { R.msg = 'Dirección de servidor no válida'; return; }
  R.ws = ws;
  ws.onmessage = ev => recibirRed(JSON.parse(ev.data));
  ws.onclose = () => { if (R.ws === ws) { R.ws = null; R.slot = -1; R.msg = 'Sin conexión con el servidor. Esc para volver.'; if (online()) S.pant = 'sala'; } };
}
function salirLan() {
  const ws = R.ws; R.ws = null;
  S.modo = 'versus'; S.pant = 'menu'; S.cine = false; S.pausa = false; setActivo([true, true, false, false]);
  if (ws) ws.close();
}
function mandar(o) { if (R.ws && R.ws.readyState === 1) R.ws.send(JSON.stringify(o)); }

function recibirRed(m) {
  if (m.t === 'hola') { R.slot = m.slot; R.msg = ''; }
  if (m.t === 'lleno') R.msg = 'La sala está llena (máximo 4 jugadores)';
  if (m.t === 'lobby') {
    const eraHost = soyHost();
    R.host = m.host; R.jug = m.jug;
    m.jug.forEach((sk, i) => { if (sk !== null) S.sk[i] = sk; });
    if (S.pant !== 'sala') {
      if (soyHost() && !eraHost) S.pant = 'sala';                 // el anfitrión anterior salió
      else if (soyHost()) m.jug.forEach((v, i) => { if (v === null) activo[i] = false; });
    }
  }
  if (m.t === 'y' && soyHost()) entradas[m.slot] = { y: m.y };
  if (m.t === 'ping' && soyHost()) mandar({ t: 'pong', c: m.c, slot: m.slot });
  if (m.t === 'pong' && m.slot === R.slot) { const r = now() - m.c; R.rtt = R.rtt ? R.rtt * 0.7 + r * 0.3 : r; }
  if (m.t === 'st' && !soyHost()) aplicar(m);
}

const r1 = v => Math.round(v * 10) / 10;
function snapshot() {
  const t = now(), rel = v => Math.round(Math.max(0, v - t));
  return {
    t: 'st', pant: S.pant, s: S.s, p: p.map(r1), b: { x: r1(b.x), y: r1(b.y), vx: r1(b.vx), vy: r1(b.vy) },
    ult: S.ult, cine: S.cine, espera: S.espera, destruido: S.destruido, perdedor: S.perdedor, ganador: S.ganador, kt: S.kt, activo, sk: S.sk,
    items: S.items.map(it => ({ x: r1(it.x), y: r1(it.y), tipo: it.tipo, e: S.f - it.f0 })),
    ef: { gigante: ef.gigante.map(rel), encoger: ef.encoger.map(rel), congelar: ef.congelar.map(rel), turbo: rel(ef.turbo), escudo: ef.escudo },
    ev: R.cola.splice(0),
  };
}

// Mueve la pelota localmente (predicción del cliente); f = factor de cámara lenta.
function moverBola(f, estela) {
  const mult = (now() < ef.turbo ? 1.6 : 1) * f;
  if (estela) { trail.push({ x: b.x + BS / 2, y: b.y + BS / 2 }); if (trail.length > 14) trail.shift(); }
  b.x += b.vx * mult; b.y += b.vy * mult; S.ang += 0.2 * mult;
  if (b.y < 0) { b.y = -b.y; b.vy = Math.abs(b.vy); }
  if (b.y > H - BS) { b.y = 2 * (H - BS) - b.y; b.vy = -Math.abs(b.vy); }
}
const factorLento = () => S.cine ? 0.15 : (S.s[0] === META - 1 || S.s[1] === META - 1) ? 0.6 : 1;

function aplicar(m) {
  const t = now(), antes = S.pant;
  S.pant = m.pant;
  if (m.pant === 'sala') return;
  S.s = m.s; S.ult = m.ult; S.cine = m.cine; S.espera = m.espera; S.destruido = m.destruido; S.perdedor = m.perdedor; S.ganador = m.ganador; S.kt = m.kt;
  setActivo(m.activo); m.sk.forEach((v, i) => S.sk[i] = v);
  // La paleta propia la controla este cliente; solo se toma la del anfitrión al empezar.
  m.p.forEach((v, i) => { if (i !== R.slot || antes !== 'jugando') p[i] = v; });
  if (b && Math.hypot(m.b.x - b.x, m.b.y - b.y) > 100) trail = [];
  b = m.b;
  S.items = m.items.map(it => ({ x: it.x, y: it.y, tipo: it.tipo, f0: S.f - it.e }));
  ['gigante', 'encoger', 'congelar'].forEach(k => ef[k] = m.ef[k].map(v => v ? t + v : 0));
  ef.turbo = m.ef.turbo ? t + m.ef.turbo : 0; ef.escudo = m.ef.escudo;
  // El estado llega con medio ping de retraso: se adelanta la pelota ese tiempo.
  if (S.pant === 'jugando') for (let k = Math.min(8, Math.round(R.rtt / 2 / 16.7)); k > 0; k--) moverBola(factorLento(), false);
  m.ev.forEach(([n, a]) => VIS[n](...a));
}

function pasoCliente() {
  const i = R.slot;
  if (i >= 0 && activo[i] && now() >= ef.congelar[i]) {
    const e = controlPropio();
    if (e.up) p[i] -= SPEED;
    if (e.down) p[i] += SPEED;
    p[i] = Math.max(0, Math.min(H - altura(i), p[i]));
  }
  moverBola(factorLento(), true);
}

function red() {
  if (soyHost()) { if (S.f % 2 === 0) mandar(snapshot()); return; }   // 30 actualizaciones por segundo
  if (S.f % 60 === 0) mandar({ t: 'ping', c: now() });
  if (S.pant === 'jugando' && R.slot >= 0 && Math.abs(p[R.slot] - R.yEnv) > 0.5) { R.yEnv = p[R.slot]; mandar({ t: 'y', y: r1(p[R.slot]) }); }
}
function iniciarLan() {
  setActivo(R.jug.map(v => v !== null));
  [0, 1, 2, 3].forEach(i => entradas[i] = {});
  jugar();
}
