// Juego en red. Tres formas de conectarse, todas con el mismo protocolo de mensajes:
//  1. Sala con código, conexión DIRECTA entre navegadores (WebRTC con PeerJS). No necesita servidor propio.
//  2. Si la directa falla (redes estrictas), la misma sala por el servidor de RESPALDO (Cloudflare Worker, carpeta relay/).
//  3. Servidor propio en la red local (servidor.js), como antes.
// El anfitrión simula la partida; cada cliente mueve su propia paleta y predice la pelota.

// URL del servidor de respaldo (Cloudflare Worker). Vacía = sin respaldo. También se puede pasar ?relay=wss://...
const RELAY_DEF = '';
const PREFIJO = 'pongtamashii-';
const HUB = { on: false, peer: null, relay: null, cli: new Map(), codigo: '', via: [null, null, null, null] };

const qp = k => (typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search).get(k) : null);
const relayUrl = () => (qp('relay') || RELAY_DEF).replace(/\/+$/, '');
const hayPeer = () => typeof Peer !== 'undefined';
const nuevoCodigo = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const enlaceSala = () => (typeof location !== 'undefined' ? `${location.origin}${location.pathname}?sala=${HUB.codigo}` : '');

// Servidor propio (servidor.js): mismo host, o ?servidor=mi-tunel.trycloudflare.com
function urlServidor() {
  if (typeof location === 'undefined') return null;
  const q = qp('servidor');
  if (q) {
    if (/^wss?:\/\//.test(q)) return q.replace(/\/+$/, '') + (q.endsWith('/ws') ? '' : '/ws');
    return 'wss://' + q.replace(/^https?:\/\//, '').replace(/\/.*$/, '') + '/ws';
  }
  if (!location.protocol.startsWith('http') || location.hostname.endsWith('github.io')) return null;
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
}

/* ---------- Pantalla "Jugar en red" ---------- */
function abrirRed() { S.pant = 'red'; S.redSel = 0; R.msg = ''; }
function opcionesRed() {
  const o = [
    { t: 'Crear sala', d: 'serás el anfitrión y recibirás un código', f: () => crearSala() },
    { t: 'Unirse con código', d: 'escribe el código que te pasó el anfitrión', f: pedirCodigo },
  ];
  if (urlServidor()) o.push({ t: 'Servidor de esta red', d: 'usa el servidor.js que abriste', f: conectar });
  o.push({ t: 'Volver', d: '', f: () => { S.pant = 'menu'; } });
  return o;
}
function teclaRed(k, ok) {
  const L = opcionesRed();
  if (k === 'escape') { S.pant = 'menu'; return; }
  if (k === 'arrowup' || k === 'arrowdown') { S.redSel = mover(S.redSel || 0, L.length, k); sonido('menu'); return; }
  if (ok) L[Math.min(S.redSel || 0, L.length - 1)].f();
}

/* ---------- Conexiones ---------- */
function cerrarConexiones() {
  const ws = R.ws; R.ws = null; R.enviar = null;
  if (ws) try { ws.close(); } catch (e) {}
  if (HUB.relay) { try { HUB.relay.close(); } catch (e) {} HUB.relay = null; }
  if (HUB.peer) { try { HUB.peer.destroy(); } catch (e) {} HUB.peer = null; }
  HUB.cli.forEach(c => { try { c.cerrar(); } catch (e) {} });
  HUB.cli.clear(); HUB.on = false;
}
function prepararSala() {
  cerrarConexiones();
  if (!online()) R.skLocal = S.sk.slice();          // en red las skins las reparte la sala; al salir se restauran
  R.perfilRed = [null, null, null, null];
  S.modo = 'lan'; S.pant = 'sala'; S.texto = ''; S.pausa = false;
  R.slot = -1; R.host = -1; R.jug = [null, null, null, null]; R.via = null; R.rtt = 0; HUB.codigo = '';
}
function salirLan() {
  cerrarConexiones();
  S.modo = 'versus'; S.pant = 'menu'; S.cine = false; S.pausa = false; setActivo([true, true, false, false]);
  if (R.skLocal) S.sk = R.skLocal.slice();
}
function mandar(o) {
  const txt = JSON.stringify(o);
  if (HUB.on) hubEnviarTodos(txt);
  else if (R.enviar) R.enviar(txt);
}
function cambiarSkinRed() {
  if (R.slot < 0) return;
  const sk = (S.sk[R.slot] + 1) % SKINS.length;
  if (HUB.on) { R.jug[R.slot] = sk; hubLobby(); } else mandar({ t: 'sk', sk });
}

/* ---------- Anfitrión: su navegador hace de servidor de la sala ---------- */
function crearSala(intento = 0) {
  prepararSala();
  const codigo = nuevoCodigo();
  HUB.codigo = codigo; HUB.on = true;
  R.slot = 0; R.host = 0; R.jug = [R.skLocal ? R.skLocal[0] : S.sk[0], null, null, null]; HUB.via = ['anfitrión', null, null, null];
  R.msg = 'Creando la sala...';
  let lista = false;
  const listo = () => { if (!lista) { lista = true; R.msg = ''; } };

  if (hayPeer()) {
    const peer = new Peer(PREFIJO + codigo.toLowerCase());
    HUB.peer = peer;
    peer.on('open', listo);
    peer.on('connection', conn => {
      const key = 'p2p:' + conn.peer;
      conn.on('open', () => hubEntra(key, txt => { if (conn.open) conn.send(txt); }, 'directa', () => conn.close()));
      conn.on('data', d => hubRecibe(key, d));
      conn.on('close', () => hubSale(key));
      conn.on('error', () => hubSale(key));
    });
    peer.on('error', e => {
      if (e.type === 'unavailable-id' && intento < 3) return crearSala(intento + 1);   // código repetido: otro
      if (!lista && !HUB.relay) R.msg = 'No se pudo crear la sala directa. Revisa tu conexión a internet.';
    });
  }
  const ru = relayUrl();
  if (ru) {
    let ws;
    try { ws = new WebSocket(`${ru}/sala/${codigo}?rol=host`); } catch (e) { ws = null; }
    if (ws) {
      HUB.relay = ws;
      ws.onopen = listo;
      ws.onmessage = ev => {
        let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        const key = 'relay:' + m.id;
        if (m.t === 'relay-entra') hubEntra(key, txt => { if (ws.readyState === 1) ws.send(JSON.stringify({ to: m.id, d: txt })); }, 'respaldo',
          () => { if (ws.readyState === 1) ws.send(JSON.stringify({ to: m.id, cerrar: true })); });
        if (m.t === 'relay-msg') hubRecibe(key, m.d);
        if (m.t === 'relay-sale') hubSale(key);
      };
      ws.onclose = () => { if (HUB.relay === ws) HUB.relay = null; };
    }
  }
  if (!hayPeer() && !ru) R.msg = 'No se pudo cargar la conexión directa (¿sin internet?)';
}

function hubEntra(key, enviar, via, cerrar) {
  if (HUB.cli.has(key)) return;
  const slot = R.jug.findIndex((v, i) => i > 0 && v === null);
  if (slot < 0 || S.pant !== 'sala') {
    enviar(JSON.stringify({ t: 'lleno' }));
    setTimeout(cerrar, 300); return;
  }
  HUB.cli.set(key, { slot, enviar, cerrar });
  R.jug[slot] = slot % SKINS.length; HUB.via[slot] = via;
  enviar(JSON.stringify({ t: 'hola', slot }));
  hubLobby(); sonido('menu');
}
function hubRecibe(key, d) {
  const c = HUB.cli.get(key);
  if (!c) return;
  let m;
  try { m = typeof d === 'string' ? JSON.parse(d) : d; } catch (e) { return; }
  if (!m || typeof m !== 'object') return;
  if (m.t === 'sk') { R.jug[c.slot] = (Number(m.sk) || 0) % SKINS.length; hubLobby(); return; }
  if (!['y', 'ping', 'perfil', 'esp'].includes(m.t)) return;   // lo único que pueden enviar los jugadores
  m.slot = c.slot; recibirRed(m);
}
function hubSale(key) {
  const c = HUB.cli.get(key);
  if (!c) return;
  HUB.cli.delete(key); R.jug[c.slot] = null; HUB.via[c.slot] = null;
  hubLobby();
}
function hubLobby() {
  const m = { t: 'lobby', host: 0, jug: R.jug.slice(), via: HUB.via.slice() };
  hubEnviarTodos(JSON.stringify(m)); recibirRed(m);
}
function hubEnviarTodos(txt) { HUB.cli.forEach(c => { try { c.enviar(txt); } catch (e) {} }); }

/* ---------- Cliente: entra a una sala por código ---------- */
function pedirCodigo() {
  const c = (typeof prompt === 'function' ? prompt('Código de la sala (4 letras o números):') || '' : '').trim().toUpperCase();
  if (!c) return;
  if (!/^[A-Z0-9]{4}$/.test(c)) { R.msg = 'Código no válido: son 4 letras o números'; return; }
  unirseSala(c);
}
function unirseSala(codigo) {
  prepararSala();
  HUB.codigo = codigo;
  R.msg = 'Conectando directo...';
  const ru = relayUrl();
  let resuelto = false, timer = null;

  const respaldo = motivo => {
    if (resuelto) return;
    resuelto = true; clearTimeout(timer);
    if (HUB.peer) { try { HUB.peer.destroy(); } catch (e) {} HUB.peer = null; }
    if (!ru) {
      R.msg = motivo === 'no-existe' ? `No existe la sala ${codigo}` : 'No se pudo conectar directo y no hay servidor de respaldo configurado';
      return;
    }
    R.msg = 'Conexión directa bloqueada; probando el servidor de respaldo...';
    let ws;
    try { ws = new WebSocket(`${ru}/sala/${codigo}?rol=cliente`); } catch (e) { R.msg = 'Dirección de respaldo no válida'; return; }
    R.ws = ws;
    R.enviar = txt => { if (ws.readyState === 1) ws.send(txt); };
    ws.onopen = () => { R.msg = ''; };
    ws.onmessage = ev => { try { recibirRed(JSON.parse(ev.data)); } catch (e) {} };
    ws.onclose = e => {
      if (R.ws !== ws) return;
      R.ws = null; R.enviar = null; R.slot = -1;
      R.msg = ({ 4002: 'La sala está llena', 4003: 'El anfitrión salió. Esc para volver.', 4004: `No existe la sala ${codigo}` })[e.code]
        || 'Se cortó la conexión. Esc para volver.';
      if (online()) S.pant = 'sala';
    };
  };

  if (!hayPeer()) return respaldo('sin-p2p');
  const peer = new Peer();
  HUB.peer = peer;
  timer = setTimeout(() => respaldo('tiempo'), 9000);
  peer.on('open', () => {
    const conn = peer.connect(PREFIJO + codigo.toLowerCase(), { reliable: true });
    conn.on('open', () => {
      if (resuelto) return conn.close();
      resuelto = true; clearTimeout(timer); R.msg = '';
      R.enviar = txt => { if (conn.open) conn.send(txt); };
    });
    conn.on('data', d => { try { recibirRed(typeof d === 'string' ? JSON.parse(d) : d); } catch (e) {} });
    conn.on('close', () => {
      if (HUB.peer !== peer || !R.enviar) return;
      R.enviar = null; R.slot = -1;
      R.msg = 'El anfitrión salió o se cortó la conexión. Esc para volver.';
      if (online()) S.pant = 'sala';
    });
  });
  peer.on('error', e => respaldo(e.type === 'peer-unavailable' ? 'no-existe' : e.type));
}

/* ---------- Servidor propio (servidor.js) ---------- */
function conectar() {
  prepararSala();
  const url = urlServidor();
  if (!url) { R.msg = 'No hay servidor local: usa "Crear sala" o abre el juego desde servidor.js'; return; }
  R.msg = 'Conectando...';
  let ws;
  try { ws = new WebSocket(url); } catch (e) { R.msg = 'Dirección de servidor no válida'; return; }
  R.ws = ws;
  R.enviar = txt => { if (ws.readyState === 1) ws.send(txt); };
  ws.onmessage = ev => recibirRed(JSON.parse(ev.data));
  ws.onclose = () => { if (R.ws === ws) { R.ws = null; R.enviar = null; R.slot = -1; R.msg = 'Sin conexión con el servidor. Esc para volver.'; if (online()) S.pant = 'sala'; } };
}

/* ---------- Mensajes del juego (iguales para las tres conexiones) ---------- */
function recibirRed(m) {
  if (m.t === 'hola') {
    R.slot = m.slot; R.msg = '';
    // Al entrar: la skin elegida en "Skins" y las estadísticas del personaje (perfil J1).
    mandar({ t: 'sk', sk: R.skLocal ? R.skLocal[0] : S.sk[0] });
    mandar({ t: 'perfil', p: resumenPerfil(perfiles[0]) });
  }
  if (m.t === 'perfil' && soyHost() && m.slot >= 0 && m.slot < 4) R.perfilRed[m.slot] = limpiarStats(m.p);
  if (m.t === 'esp' && soyHost() && m.slot >= 0 && m.slot < 4) intentarEspecial(m.slot);
  if (m.t === 'lleno') R.msg = 'La sala está llena o la partida ya empezó';
  if (m.t === 'lobby') {
    const eraHost = soyHost();
    R.host = m.host; R.jug = m.jug; R.via = m.via || null;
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
    rpg: [0, 1, 2, 3].map(statsDe), ki: S.ki.map(Math.round), armado: S.armado,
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
  if (m.pant === 'fin_vs' && antes !== 'fin_vs') xpFinRed(m.ganador);
  R.rpg = m.rpg; S.ki = m.ki; S.armado = m.armado;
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
  m.ev.forEach(([n, a]) => { if (VIS[n]) VIS[n](...a); });
}

function pasoCliente() {
  const i = R.slot;
  if (i >= 0 && activo[i] && now() >= ef.congelar[i]) {
    const e = controlPropio(), v = velPaleta(i);
    if (e.up) p[i] -= v;
    if (e.down) p[i] += v;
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
