// Servidor de PONG 魂 para LAN / internet — sin dependencias.
// Uso: node servidor.js [puerto]   (por defecto 8081; si está ocupado prueba el siguiente)
// Sirve los archivos del juego y reenvía mensajes WebSocket entre hasta 4 jugadores.
// El primer jugador conectado es el anfitrión: él simula la partida y los demás envían su posición.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');

const PUERTO = Number(process.argv[2]) || 8081;
const RAIZ = __dirname;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.md': 'text/plain; charset=utf-8' };
const slots = [null, null, null, null]; // { sock, sk }

const srv = http.createServer((req, res) => {
  let ruta;
  try { ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  if (ruta === '/') { console.log(`Visita desde ${req.socket.remoteAddress}`); ruta = '/index.html'; }
  const archivo = path.join(RAIZ, path.normalize(ruta));
  // Solo archivos dentro de la carpeta del juego (evita rutas como /../../).
  if (!archivo.startsWith(RAIZ + path.sep) || !TIPOS[path.extname(archivo)]) { res.writeHead(404); return res.end(); }
  fs.readFile(archivo, (err, datos) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)], 'Cache-Control': 'no-store' });
    res.end(datos);
  });
});

const anfitrion = () => slots.findIndex(s => s);

function marco(txt) {
  const d = Buffer.from(txt);
  let h;
  if (d.length < 126) h = Buffer.from([0x81, d.length]);
  else if (d.length < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(d.length, 2); }
  else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(d.length), 2); }
  return Buffer.concat([h, d]);
}
function enviar(sock, txt) { if (!sock.destroyed) sock.write(marco(txt)); }

// Lee un marco WebSocket completo (los del navegador vienen enmascarados).
function leer(b) {
  if (b.length < 2) return null;
  const op = b[0] & 15, mask = b[1] & 128;
  let n = b[1] & 127, o = 2;
  if (n === 126) { if (b.length < 4) return null; n = b.readUInt16BE(2); o = 4; }
  else if (n === 127) { if (b.length < 10) return null; n = Number(b.readBigUInt64BE(2)); o = 10; }
  const mk = mask ? 4 : 0;
  if (b.length < o + mk + n) return null;
  const data = Buffer.from(b.subarray(o + mk, o + mk + n));
  if (mask) { const k = b.subarray(o, o + 4); for (let i = 0; i < n; i++) data[i] ^= k[i & 3]; }
  return { op, txt: data.toString('utf8'), len: o + mk + n };
}

function lobby() {
  const txt = JSON.stringify({ t: 'lobby', host: anfitrion(), jug: slots.map(s => s ? s.sk : null) });
  slots.forEach(s => s && enviar(s.sock, txt));
}

function recibir(slot, txt) {
  let m;
  try { m = JSON.parse(txt); } catch { return; }
  if (m.t === 'sk') { slots[slot].sk = Number(m.sk) || 0; lobby(); return; }
  const h = anfitrion();
  if (slot === h) slots.forEach((s, i) => { if (s && i !== slot) enviar(s.sock, txt); }); // estado → todos
  else if (slots[h]) { m.slot = slot; enviar(slots[h].sock, JSON.stringify(m)); }       // posición → anfitrión
}

srv.on('upgrade', (req, sock) => {
  if (!req.url.startsWith('/ws') || !req.headers['sec-websocket-key']) return sock.destroy();
  const acc = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
  sock.setNoDelay(true);
  const slot = slots.indexOf(null);
  if (slot < 0) { enviar(sock, JSON.stringify({ t: 'lleno' })); return sock.end(); }
  slots[slot] = { sock, sk: slot };
  enviar(sock, JSON.stringify({ t: 'hola', slot }));
  lobby();
  console.log(`Jugador ${slot + 1} conectado (${req.socket.remoteAddress})`);

  let buf = Buffer.alloc(0), fuera = false;
  const salir = () => {
    if (fuera) return;
    fuera = true; slots[slot] = null; lobby();
    console.log(`Jugador ${slot + 1} salió`);
  };
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    let r;
    while ((r = leer(buf))) {
      buf = buf.subarray(r.len);
      if (r.op === 8) { sock.end(); return salir(); }
      if (r.op === 1) recibir(slot, r.txt);
    }
  });
  sock.on('close', salir);
  sock.on('error', salir);
});

// Si el puerto está ocupado (en Windows a veces sale como EACCES), prueba el siguiente.
let puerto = PUERTO;
srv.on('error', e => {
  if ((e.code === 'EACCES' || e.code === 'EADDRINUSE') && puerto < PUERTO + 20) {
    console.log(`Puerto ${puerto} ocupado o bloqueado, probando ${puerto + 1}...`);
    srv.listen(++puerto, '0.0.0.0');
  } else { console.error('No se pudo abrir el servidor:', e.message); process.exit(1); }
});
srv.on('listening', () => {
  console.log('PONG 魂 listo. Abre esta dirección en cada dispositivo de la misma red:');
  for (const l of Object.values(os.networkInterfaces()).flat())
    if (l.family === 'IPv4' && !l.internal) console.log(`  http://${l.address}:${puerto}`);
  console.log(`  (en este equipo: http://localhost:${puerto})`);
});
srv.listen(puerto, '0.0.0.0');
