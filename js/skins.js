// Skins: textura de paleta, textura de pelota y efecto de gol. Homenajes a otros juegos, sin usar sus imágenes.
const TCOL = ['#00f0f0', '#f0f000', '#a000f0', '#00f000', '#f00000', '#3355ff', '#f0a000'];
const SPR1 = ['0100010', '0011100', '0111110', '1101011', '1111111', '0100010'];
const SPR2 = ['0100010', '0011100', '0111110', '1101011', '1111111', '1000001'];

function bloque(bx, by, bw, bh, c) {
  const bv = Math.max(1, Math.floor(Math.min(bw, bh) / 5));
  x.fillStyle = c; x.fillRect(bx, by, bw, bh);
  x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(bx, by, bw, bv); x.fillRect(bx, by, bv, bh);
  x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(bx, by + bh - bv, bw, bv); x.fillRect(bx + bw - bv, by, bv, bh);
}
function sprite(s, sx, sy, px, c) {
  x.fillStyle = c;
  s.forEach((row, r) => { for (let k = 0; k < row.length; k++) if (row[k] === '1') x.fillRect(sx + k * px, sy + r * px, px, px); });
}

function tronPala(w, h, c, t) {
  x.fillStyle = '#011'; x.fillRect(-w / 2, -h / 2, w, h);
  x.shadowBlur = 14; x.shadowColor = c; x.strokeStyle = c; x.lineWidth = 2; x.strokeRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2);
  x.fillStyle = c; const o = (t / 25) % 12;
  for (let y = -h / 2 + o; y < h / 2 - 2; y += 12) x.fillRect(-w / 2 + 4, y, w - 8, 2);
  x.shadowBlur = 0; x.lineWidth = 1;
}
function snakePala(w, h) {
  for (let k = 0, y = -h / 2; y < h / 2; y += 14, k++) {
    x.fillStyle = k % 2 ? '#22aa22' : '#44ff33'; x.fillRect(-w / 2, y, w, Math.min(13, h / 2 - y));
    x.fillStyle = 'rgba(0,60,0,.5)'; x.beginPath(); x.moveTo(0, y + 2); x.lineTo(4, y + 6); x.lineTo(0, y + 10); x.lineTo(-4, y + 6); x.closePath(); x.fill();
  }
  x.fillStyle = '#fff'; x.fillRect(-5, -h / 2 + 3, 4, 4); x.fillRect(1, -h / 2 + 3, 4, 4);
  x.fillStyle = '#000'; x.fillRect(-4, -h / 2 + 4, 2, 2); x.fillRect(2, -h / 2 + 4, 2, 2);
}
function tetrisPala(w, h) {
  for (let k = 0, y = -h / 2; y < h / 2 - 1; y += w, k++) bloque(-w / 2, y, w, Math.min(w, h / 2 - y), TCOL[k % 7]);
}
function pacPala(w, h) {
  x.fillStyle = '#000814'; x.fillRect(-w / 2, -h / 2, w, h);
  x.strokeStyle = '#2121ff'; x.lineWidth = 2; x.strokeRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2);
  x.fillStyle = '#ffb8ae'; for (let y = -h / 2 + 8; y < h / 2 - 6; y += 12) x.fillRect(-1, y, 2, 2);
  if (S.f % 30 < 15) { x.beginPath(); x.arc(0, 0, 3.5, 0, Math.PI * 2); x.fill(); }
  x.lineWidth = 1;
}
function arkPala(w, h) {
  const g = x.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, '#555'); g.addColorStop(0.5, '#f4f4ff'); g.addColorStop(1, '#555');
  x.fillStyle = g; x.fillRect(-w / 2, -h / 2 + 8, w, h - 16);
  x.fillStyle = '#e02020'; x.fillRect(-w / 2, -h / 2, w, 8); x.fillRect(-w / 2, h / 2 - 8, w, 8);
  x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(-w / 2 + 2, -h / 2 + 1, w - 4, 2); x.fillRect(-w / 2 + 2, h / 2 - 7, w - 4, 2);
  x.fillStyle = '#39f'; x.fillRect(-w / 2, -3, w, 6);
}
function invPala(w, h, c) {
  x.fillStyle = 'rgba(204,85,255,.15)'; x.fillRect(-w / 2, -h / 2, w, h);
  const s = S.f % 40 < 20 ? SPR1 : SPR2;
  for (let y = -h / 2; y < h / 2 - 11; y += 14) sprite(s, -7, y, 2, c);
}

function tronBola(r, c) {
  x.shadowBlur = 15; x.shadowColor = c; x.fillStyle = '#012';
  x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.fill();
  x.strokeStyle = c; x.lineWidth = 2; x.stroke();
  x.beginPath(); x.arc(0, 0, r - 3.5, 0, Math.PI * 1.2); x.stroke();
  x.lineWidth = 1; x.shadowBlur = 0;
}
function snakeBola(r) {
  x.fillStyle = '#e22'; x.beginPath(); x.arc(0, 1, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(-r / 3, -r / 4, r / 4, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#6b3'; x.fillRect(-1, -r - 2, 2, 4);
  x.fillStyle = '#3c3'; x.beginPath(); x.ellipse(3, -r - 1, 3.5, 1.8, -0.5, 0, Math.PI * 2); x.fill();
}
function tetrisBola() {
  [[-7.5, -5], [-2.5, -5], [2.5, -5], [-2.5, 0]].forEach(([bx, by]) => bloque(bx, by, 5, 5, '#a000f0'));
}
function pacBola(r, c, t) {
  const a = 0.25 + 0.25 * Math.sin(t / 80);
  x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r + 1, a, Math.PI * 2 - a); x.closePath(); x.fill();
  x.fillStyle = '#000'; x.beginPath(); x.arc(1, -r / 2, 1.4, 0, Math.PI * 2); x.fill();
}
function arkBola(r) {
  const g = x.createRadialGradient(-r / 3, -r / 3, 1, 0, 0, r);
  g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#aab'); g.addColorStop(1, '#334');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.fill();
}
function invBola(r, c) { sprite(S.f % 40 < 20 ? SPR1 : SPR2, -7, -6, 2, c); }

const SKINS = [
  { n: 'Tron',     c: '#00e5ff', gol: 'derezz',    pala: tronPala,   bola: tronBola,   g: 'Gol: todo se desintegra en fragmentos de luz' },
  { n: 'Snake',    c: '#44ff33', gol: 'serpiente', pala: snakePala,  bola: snakeBola,  g: 'Gol: una serpiente cruza la pantalla' },
  { n: 'Tetris',   c: '#ff9900', gol: 'tetris',    pala: tetrisPala, bola: tetrisBola, g: 'Gol: cuatro filas de bloques se borran' },
  { n: 'Pac-Man',  c: '#ffd400', gol: 'waka',      pala: pacPala,    bola: pacBola,    g: 'Gol: un Pac-Man gigante se come los puntos' },
  { n: 'Arkanoid', c: '#cfd8ff', gol: 'ladrillos', pala: arkPala,    bola: arkBola,    g: 'Gol: llueven ladrillos rotos' },
  { n: 'Invaders', c: '#cc55ff', gol: 'invasion',  pala: invPala,    bola: invBola,    g: 'Gol: explosión pixelada con onda expansiva' },
];
