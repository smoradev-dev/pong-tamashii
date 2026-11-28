// Dibujo: fondo, campo, HUD, pantallas y menús. Solo lee el estado; no cambia la partida.
function fondo(t) {
  const h = (t / 80) % 40;
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `hsl(${250 + h},55%,9%)`); g.addColorStop(1, `hsl(${320 + h},55%,20%)`);
  x.fillStyle = g; x.fillRect(-30, -30, W + 60, H + 60);
  const sg = x.createRadialGradient(W / 2, H * 0.62, 10, W / 2, H * 0.62, 170);
  sg.addColorStop(0, 'rgba(255,80,100,.35)'); sg.addColorStop(1, 'rgba(255,80,100,0)');
  x.fillStyle = sg; x.fillRect(W / 2 - 180, H * 0.62 - 180, 360, 360);
  x.fillStyle = 'rgba(255,183,197,.75)';
  petalos.forEach(pt => { x.beginPath(); x.ellipse(pt.x, pt.y, pt.s, pt.s / 2, pt.r, 0, Math.PI * 2); x.fill(); });
}

// Texto pequeño en español debajo de un texto en japonés.
function subtitulo(txt, sx, sy, tam = 12, color = '#fff') {
  x.save(); x.font = `italic bold ${tam}px monospace`; x.textAlign = 'center';
  x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.85)'; x.strokeText(txt, sx, sy);
  x.fillStyle = color; x.fillText(txt, sx, sy); x.restore();
}

function lineasVel(cx, cy, k) {
  if (OPC.suave) k *= 0.4;
  x.strokeStyle = `rgba(255,255,255,${0.35 * k})`;
  for (let j = 0; j < 40; j++) {
    const a = Math.random() * Math.PI * 2, r1 = rnd(170, 260);
    x.lineWidth = rnd(1, 3); x.beginPath();
    x.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.lineTo(cx + Math.cos(a) * 600, cy + Math.sin(a) * 600); x.stroke();
  }
  x.lineWidth = 1;
}

function dibPala(sk, h, t, frozen) {
  SKINS[sk].pala(PW, h, SKINS[sk].c, t);
  if (frozen) {
    x.fillStyle = 'rgba(160,230,255,.6)'; x.fillRect(-PW / 2 - 2, -h / 2 - 2, PW + 4, h + 4);
    x.strokeStyle = '#fff'; x.beginPath();
    for (let y = -h / 2; y < h / 2; y += 16) { x.moveTo(-PW / 2, y); x.lineTo(PW / 2, y + 8); }
    x.stroke();
  }
}

function dibParticulas() {
  parts.forEach(q => {
    x.globalAlpha = Math.max(0, q.life / q.L); x.fillStyle = q.c;
    if (q.forma === 'ladrillo') {
      x.save(); x.translate(q.x, q.y); x.rotate(q.rot); x.fillRect(-6, -3, 12, 6);
      x.strokeStyle = 'rgba(0,0,0,.5)'; x.strokeRect(-6, -3, 12, 6); x.restore();
    } else x.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s);
  });
  x.globalAlpha = 1;
}

function dibEfectos(pantalla) {
  efectos.forEach(e => {
    if (PANTALLA.has(e.tipo) !== pantalla || e.age < 0) return;
    const k = e.age / e.dur;
    if (e.tipo === 'anillo') {
      x.globalAlpha = 1 - k; x.strokeStyle = e.c; x.lineWidth = Math.max(1, 8 * (1 - k));
      x.beginPath(); x.arc(e.x, e.y, e.r * (1 - Math.pow(1 - k, 3)), 0, Math.PI * 2); x.stroke();
      x.globalAlpha = 1; x.lineWidth = 1;
    }
    if (e.tipo === 'lineas') {
      x.fillStyle = e.c; x.globalAlpha = (1 - k) * (OPC.suave ? 0.3 : 1);
      for (let j = 0; j < 10; j++) x.fillRect(0, (j * 41 + e.age * 9) % H, W, 2);
      for (let j = 0; j < 14; j++) x.fillRect((j * 61 + e.age * 5) % W, 0, 2, H);
      x.globalAlpha = 1;
    }
    if (e.tipo === 'serpiente') {
      for (let sg = 11; sg >= 0; sg--) {
        const ag = e.age - sg * 1.5, sx = e.x + e.dir * ag * 9, sy = e.y + Math.sin(ag * 0.25) * 40;
        x.fillStyle = sg === 0 ? '#7f7' : (sg % 2 ? '#2a2' : '#4f4'); x.fillRect(sx - 7, sy - 7, 14, 14);
        if (sg === 0) { x.fillStyle = '#000'; x.fillRect(sx - 3, sy - 4, 2, 2); x.fillRect(sx + 2, sy - 4, 2, 2); x.fillStyle = '#f33'; x.fillRect(sx + e.dir * 7, sy, e.dir * 6, 2); }
      }
    }
    if (e.tipo === 'tetris') {
      for (let r = 0; r < 4; r++) {
        const ry = e.y - 52 + r * 26, hh = k < 0.5 ? 26 : 26 * (1 - (k - 0.5) * 2);
        for (let bx = 0; bx < W; bx += 26) {
          if (k < 0.5 && S.f % 6 < 3 && !OPC.suave) { x.fillStyle = '#fff'; x.fillRect(bx, ry, 26, hh); }
          else bloque(bx, ry + (26 - hh) / 2, 26, hh, TCOL[(bx / 26 + r) % 7]);
        }
      }
    }
    if (e.tipo === 'pacman') {
      const px = e.dir > 0 ? -40 + e.age * 12 : W + 40 - e.age * 12;
      x.fillStyle = '#ffb8ae';
      for (let dx = 20; dx < W; dx += 40) if ((e.dir > 0 && dx > px) || (e.dir < 0 && dx < px)) { x.beginPath(); x.arc(dx, e.y, 4, 0, Math.PI * 2); x.fill(); }
      const a = 0.05 + 0.3 * Math.abs(Math.sin(e.age * 0.4));
      x.save(); x.translate(px, e.y); if (e.dir < 0) x.scale(-1, 1);
      x.fillStyle = '#ffd400'; x.shadowBlur = 20; x.shadowColor = '#ffd400';
      x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 36, a * Math.PI, (2 - a) * Math.PI); x.closePath(); x.fill();
      x.fillStyle = '#000'; x.beginPath(); x.arc(6, -18, 4, 0, Math.PI * 2); x.fill();
      x.restore(); x.shadowBlur = 0;
    }
    if (e.tipo === 'corte') {
      const ent = Math.min(1, e.age / 8), sal = e.age > e.dur - 10 ? (e.age - (e.dur - 10)) / 10 : 0;
      x.save(); x.translate((1 - ent) * W * -e.dir + sal * W * e.dir, 0);
      x.globalAlpha = 0.8; x.fillStyle = e.c;
      x.beginPath(); x.moveTo(0, H / 2 - 45); x.lineTo(W, H / 2 - 75); x.lineTo(W, H / 2 + 15); x.lineTo(0, H / 2 + 45); x.closePath(); x.fill();
      x.fillStyle = 'rgba(0,0,0,.25)';
      for (let j = 0; j < 12; j++) { const sx = ((j * 90 + e.age * 25 * e.dir) % (W + 90) + W + 90) % (W + 90) - 90; x.fillRect(sx, H / 2 - 55, 30, 4); x.fillRect(sx + 40, H / 2 + 20, 50, 3); }
      x.globalAlpha = 1; x.textAlign = 'center';
      x.font = 'bold 64px sans-serif'; x.fillStyle = 'rgba(255,255,255,.35)'; x.fillText(e.k, e.dir > 0 ? W - 120 : 120, H / 2 + 10);
      x.font = 'bold 40px monospace'; x.lineWidth = 6; x.strokeStyle = '#000'; x.strokeText(e.t, W / 2, H / 2 + 2);
      x.fillStyle = '#fff'; x.fillText(e.t, W / 2, H / 2 + 2); x.lineWidth = 1;
      x.restore();
    }
    if (e.tipo === 'kanji') {
      const sc = 1 + 2 * Math.max(0, 1 - e.age / 8), al = e.age > e.dur - 15 ? (e.dur - e.age) / 15 : 1;
      x.save(); x.globalAlpha = Math.max(0, al); x.translate(W / 2, 130); x.scale(sc, sc); x.rotate(-0.08);
      x.font = 'bold 50px sans-serif'; x.textAlign = 'center'; x.lineWidth = 8; x.strokeStyle = '#000'; x.strokeText(e.t, 0, 0);
      x.fillStyle = e.c; x.fillText(e.t, 0, 0);
      if (TRAD[e.t]) subtitulo(TRAD[e.t], 0, 26, 16);
      x.restore(); x.lineWidth = 1;
    }
  });
}

function mundo(t) {
  const turbo = t < ef.turbo;
  x.setLineDash([10, 10]); x.strokeStyle = 'rgba(255,255,255,.25)';
  x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.stroke(); x.setLineDash([]);

  for (let eq = 0; eq < 2; eq++) if (ef.escudo[eq]) {
    const gx = eq === 0 ? 6 : W - 6;
    x.strokeStyle = '#44ff88'; x.shadowBlur = 15; x.shadowColor = '#44ff88'; x.globalAlpha = 0.6 + 0.3 * Math.sin(S.f / 5); x.lineWidth = 4;
    x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke();
    x.globalAlpha = 1; x.lineWidth = 1; x.shadowBlur = 0;
  }

  S.items.forEach(it => {
    const P = POD[it.tipo], a = S.f - it.f0;
    x.save(); x.translate(it.x, it.y + Math.sin(a / 10) * 4); x.scale(Math.min(1, a / 15), Math.min(1, a / 15));
    x.shadowBlur = 20; x.shadowColor = P.c;
    x.save(); x.rotate(a / 30); x.beginPath();
    for (let j = 0; j < 16; j++) { const rr = j % 2 ? 9 : 18, an = j * Math.PI / 8; x.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
    x.closePath(); x.globalAlpha = 0.5; x.fillStyle = P.c; x.fill(); x.globalAlpha = 1; x.restore();
    x.beginPath(); x.arc(0, 0, 11, 0, Math.PI * 2); x.fillStyle = '#111'; x.fill(); x.strokeStyle = P.c; x.lineWidth = 2; x.stroke();
    x.fillStyle = P.c; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(P.k, 0, 1); x.textBaseline = 'alphabetic';
    x.shadowBlur = 0; subtitulo(it.tipo, 0, 30, 10, P.c);
    x.restore(); x.lineWidth = 1;
  });

  dibEfectos(false);

  const colEstela = turbo ? '#ffa500' : SKINS[S.sk[S.ult]].c;
  trail.forEach((q, k) => { x.globalAlpha = k / trail.length * 0.5; x.fillStyle = colEstela; x.fillRect(q.x - BS / 2, q.y - BS / 2, BS, BS); });
  x.globalAlpha = 1;

  // Durante el juego, paletas y pelota se dibujan al final (encima de carteles y textos).
  if (!capaJuegoEncima()) dibJuego(t);

  dibParticulas();
  if (turbo) { x.fillStyle = 'rgba(255,255,255,.15)'; for (let j = 0; j < 12; j++) x.fillRect(rnd(0, W), rnd(0, H), rnd(40, 160), 2); }
}

// Paletas y pelota. Mientras se juega van en la capa superior para que ningún cartel las tape.
const capaJuegoEncima = () => (S.pant === 'jugando' || S.pant === 'kaboom') && !S.pausa;
function dibJuego(t) {
  for (let i = 0; i < 4; i++) {
    if (!activo[i] || S.destruido === i % 2) continue;
    const h = altura(i);
    x.save(); x.translate(PX[i] + PW / 2, p[i] + h / 2); x.scale(1 - S.sq[i] * 0.5, 1 + S.sq[i] * 0.3);
    dibPala(S.sk[i], h, t, t < ef.congelar[i]);
    x.restore();
    if (online() && i === R.slot) { x.fillStyle = '#fff'; x.font = 'bold 11px monospace'; x.textAlign = 'center'; x.fillText('TÚ', PX[i] + PW / 2, Math.max(12, p[i] - 6)); }
  }
  const turbo = t < ef.turbo;
  const niebla = S.modo === 'historia' && cap().mod === 'niebla' && b.x > 120 && b.x < W - 120;
  x.globalAlpha = niebla ? 0.08 : 1;
  x.save(); x.translate(b.x + BS / 2, b.y + BS / 2); x.rotate(S.ang);
  // Contorno oscuro + brillo: la pelota se distingue aunque pase sobre un cartel del mismo color.
  x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(0, 0, BS * 0.85, 0, Math.PI * 2); x.fill();
  if (turbo) { x.shadowBlur = 25; x.shadowColor = '#fa0'; x.fillStyle = 'rgba(255,140,0,.5)'; x.beginPath(); x.arc(0, 0, BS, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0; }
  SKINS[S.sk[S.ult]].bola(BS / 2, SKINS[S.sk[S.ult]].c, t);
  x.restore(); x.globalAlpha = 1;
}
function camara() {
  const z = S.zoom;
  if (z <= 0.001) return;
  const sc = 1 + 0.9 * z;
  x.translate(W / 2, H / 2); x.scale(sc, sc);
  x.translate(-(W / 2 + (S.cx - W / 2) * z), -(H / 2 + (S.cy - H / 2) * z));
}

function tags(eq, t) {
  const tg = new Set();
  [0, 1, 2, 3].filter(j => j % 2 === eq && activo[j]).forEach(j => {
    if (t < ef.gigante[j]) tg.add('巨'); if (t < ef.encoger[j]) tg.add('小'); if (t < ef.congelar[j]) tg.add('氷');
  });
  if (ef.escudo[eq]) tg.add('盾');
  return [...tg].map(k => `${k} ${TRAD[k] || 'escudo'}`).join('  ');
}

function hud(t) {
  x.textAlign = 'center'; x.font = 'bold 44px monospace'; x.lineWidth = 5; x.strokeStyle = '#000';
  [0, 1].forEach(i => { const px = W / 4 + i * W / 2; x.strokeText(S.s[i], px, 55); x.fillStyle = SKINS[S.sk[i]].c; x.fillText(S.s[i], px, 55); });
  x.lineWidth = 1; x.font = '12px monospace'; x.fillStyle = '#ddd';
  [0, 1].forEach(i => {
    const px = W / 4 + i * W / 2;
    if (online()) x.fillText(i === 0 ? 'EQUIPO IZQ' : 'EQUIPO DER', px, 74);
    else if (!(S.modo === 'historia' && i === 1)) x.fillText(`${monedas[i]} monedas`, px, 74);
  });
  x.font = '14px sans-serif';
  [0, 1].forEach(i => { x.fillStyle = SKINS[S.sk[i]].c; x.fillText(tags(i, t), W / 4 + i * W / 2, 94); });
  if (t < ef.turbo) { x.font = '16px sans-serif'; x.fillStyle = '#fa0'; x.fillText('速 TURBO', W / 2, 40); }
  // Cuenta regresiva antes del saque: número grande que late, con su texto en japonés y español.
  if (S.pant === 'jugando' && S.espera > 0) {
    const n = Math.ceil(S.espera / 60), fr = (S.espera % 60) / 60, sc = 1 + fr * 0.6;
    x.save(); x.translate(W / 2, H / 2 + 80); x.scale(sc, sc);
    x.font = 'bold 72px monospace'; x.lineWidth = 8; x.strokeStyle = '#000'; x.strokeText(n, 0, 0);
    x.fillStyle = `hsl(${n * 50},100%,65%)`; x.fillText(n, 0, 0); x.restore(); x.lineWidth = 1;
    x.font = 'bold 18px sans-serif'; x.fillStyle = '#fff'; x.fillText('用意...', W / 2, H / 2 + 118);
    subtitulo('¡prepárate!', W / 2, H / 2 + 136, 12);
  }
  if (S.modo === 'historia') { x.font = '13px monospace'; x.fillStyle = '#ccd'; x.fillText(cap().t, W / 2, 20); }
  if (online() && !soyHost() && R.rtt) {
    x.font = '12px monospace'; x.textAlign = 'right';
    x.fillStyle = R.rtt < 80 ? '#6f6' : R.rtt < 160 ? '#fd4' : '#f55';
    x.fillText(`ping ${Math.round(R.rtt)} ms`, W - 10, 16);
  }
}

function cine(z) {
  if (z < 0.02) return;
  lineasVel(W / 2, H / 2, z);
  x.fillStyle = '#000'; x.fillRect(0, 0, W, 48 * z); x.fillRect(0, H - 48 * z, W, 48 * z);
  if (z > 0.5 && S.pant === 'jugando') {
    x.save(); x.translate(110 + rnd(-2, 2), 34 + rnd(-2, 2)); x.rotate(-0.08);
    x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#fff'; x.strokeText('決まる!?', 0, 0);
    x.fillStyle = '#e01'; x.fillText('決まる!?', 0, 0); subtitulo('¿entra?', 0, 16, 12); x.restore(); x.lineWidth = 1;
    x.font = 'bold 14px monospace'; x.fillStyle = '#fff'; x.textAlign = 'right'; x.fillText('¿¡ENTRA!?', W - 20, H - 18);
  }
}

function cara(cx, cy, pelo, ojos) {
  x.fillStyle = pelo; x.beginPath();
  for (let k = 0; k < 7; k++) {
    const a = Math.PI + k * Math.PI / 6;
    x.lineTo(cx + Math.cos(a) * 48, cy - 6 + Math.sin(a) * 48);
    x.lineTo(cx + Math.cos(a + Math.PI / 12) * 30, cy - 6 + Math.sin(a + Math.PI / 12) * 30);
  }
  x.closePath(); x.fill();
  x.fillStyle = '#ffe0c8'; x.beginPath(); x.ellipse(cx, cy + 4, 28, 32, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = pelo; x.beginPath(); x.moveTo(cx - 31, cy - 30); x.lineTo(cx + 31, cy - 30);
  for (let k = 0; k <= 8; k++) x.lineTo(cx + 31 - k * 7.75, k % 2 ? cy - 22 : cy - 8);
  x.closePath(); x.fill();
  for (const s of [-1, 1]) {
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx + s * 12, cy + 4, 8, 10, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = ojos; x.beginPath(); x.ellipse(cx + s * 12, cy + 6, 6, 8, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#000'; x.beginPath(); x.ellipse(cx + s * 12, cy + 7, 3, 4, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + s * 12 - 2, cy + 2, 2.5, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx + s * 4, cy - 6); x.lineTo(cx + s * 20, cy - 10); x.stroke();
  }
  x.strokeStyle = '#a33'; x.beginPath(); x.moveTo(cx - 6, cy + 24); x.lineTo(cx + 6, cy + 22); x.stroke(); x.lineWidth = 1;
}

function panel(titulo, color, pie) {
  x.fillStyle = 'rgba(0,0,0,0.82)'; x.fillRect(60, 90, W - 120, 220);
  x.strokeStyle = color; x.lineWidth = 3; x.strokeRect(60, 90, W - 120, 220); x.lineWidth = 1;
  x.textAlign = 'center'; x.fillStyle = color; x.font = `bold ${26 + Math.sin(now() / 150) * 2}px monospace`;
  x.fillText(titulo, W / 2, 135);
  x.fillStyle = '#eee'; x.font = '16px monospace'; x.textAlign = 'left';
  S.texto.slice(0, Math.floor(S.tipeo)).split('\n').forEach((l, k) => x.fillText(l, 90, 180 + k * 28));
  x.textAlign = 'center'; x.fillStyle = '#aab'; x.font = '14px monospace';
  x.fillText(pie, W / 2, 290);
  if (S.modo === 'historia' && ['intro', 'capfin', 'derrota'].includes(S.pant)) cara(W - 150, 205, cap().pelo, cap().ojos);
}

function menu(t) {
  x.textAlign = 'center';
  ['P', 'O', 'N', 'G', ' ', '魂'].forEach((ch, k) => {
    x.font = k === 5 ? 'bold 70px sans-serif' : 'bold 64px monospace';
    x.fillStyle = `hsl(${(t / 10 + k * 50) % 360},100%,62%)`; x.lineWidth = 6; x.strokeStyle = '#000';
    const px = W / 2 + (k - 2.5) * 62, py = 80 + Math.sin(t / 200 + k) * 8;
    x.strokeText(ch, px, py); x.fillText(ch, px, py);
  });
  x.lineWidth = 1;
  subtitulo('(alma)', W / 2 + 2.5 * 62, 98, 11, '#ffb7c5');
  x.font = 'bold 13px monospace'; x.fillStyle = '#ffb7c5'; x.fillText('～ TAMASHII EDITION ～', W / 2, 106);
  MENU.forEach((m, i) => {
    const y = 138 + i * 34, sel = i === S.menuSel;
    if (sel) { x.fillStyle = `rgba(255,77,138,${0.25 + 0.1 * Math.sin(t / 150)})`; x.fillRect(W / 2 - 170, y - 20, 340, 37); }
    x.font = sel ? 'bold 18px monospace' : '17px monospace'; x.fillStyle = sel ? '#fff' : '#bbc';
    x.fillText(`${sel ? '▶ ' : ''}[${m.k.toUpperCase()}] ${m.t}`, W / 2, y);
    if (sel) { x.font = '11px monospace'; x.fillStyle = '#ffb7c5'; x.fillText(m.d, W / 2, y + 13); }
  });
  x.font = '11px monospace'; x.fillStyle = '#99a';
  x.fillText('↑/↓ o mando para elegir · Enter / A para entrar', W / 2, 300);
  x.fillText('Skins inspiradas en Tron, Snake, Tetris, Pac-Man, Arkanoid e Invaders', W / 2, 318);
  for (let i = 0; i < 2; i++) {
    const sk = SKINS[S.sk[i]], px = i === 0 ? 100 : W - 100;
    x.save(); x.translate(px - 20, 230); dibPala(S.sk[i], 100, t, false); x.restore();
    x.save(); x.translate(px + 22, 230); x.rotate(t / 300); sk.bola(10, sk.c, t); x.restore();
    x.textAlign = 'center'; x.font = 'bold 15px monospace'; x.fillStyle = sk.c; x.fillText(`J${i + 1}: ${sk.n}`, px, 310);
    x.font = '12px monospace'; x.fillStyle = '#ccc';
    x.fillText(`[${i === 0 ? 'C' : 'M'}] cambiar skin`, px, 328); x.fillText(`${monedas[i]} monedas`, px, 346);
  }
}

function dibOpciones(t) {
  x.textAlign = 'center'; x.font = 'bold 28px sans-serif'; x.fillStyle = '#ffb7c5';
  x.fillText('設定 · OPCIONES', W / 2, 38);
  subtitulo('(settei = configuración)', W / 2, 54, 10, '#ffb7c5');
  listaOpciones().forEach((o, i) => {
    const y = 85 + i * 34, sel = i === S.opSel;
    if (sel) { x.fillStyle = `rgba(255,77,138,${0.25 + 0.1 * Math.sin(t / 150)})`; x.fillRect(120, y - 22, W - 240, 30); }
    x.font = sel ? 'bold 16px monospace' : '16px monospace';
    x.textAlign = 'left'; x.fillStyle = sel ? '#fff' : '#bbc'; x.fillText(o.t, 140, y);
    x.textAlign = 'right'; x.fillStyle = o.tipo === 'vol' ? '#ffd400' : '#8ef'; x.fillText(o.v, W - 140, y);
  });
  x.textAlign = 'center'; x.font = '11px monospace'; x.fillStyle = '#99a';
  x.fillText('↑/↓ elegir · ←/→ o Enter cambiar · Esc volver', W / 2, H - 28);
  x.fillText('Mando: palanca o cruceta, A aceptar, B volver, Start pausa · Táctil: arrastra en tu mitad', W / 2, H - 12);
  if (S.esperandoTecla) {
    x.fillStyle = 'rgba(0,0,0,.85)'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.font = 'bold 22px monospace'; x.fillText('Pulsa la nueva tecla...', W / 2, H / 2);
    x.font = '13px monospace'; x.fillStyle = '#aab'; x.fillText('Esc para cancelar (Enter, Espacio y P están reservadas)', W / 2, H / 2 + 28);
  }
}

function dibPausa(t) {
  x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(0, 0, W, H);
  x.textAlign = 'center'; x.font = 'bold 40px sans-serif'; x.fillStyle = '#fff'; x.fillText('一時停止 · PAUSA', W / 2, 115);
  subtitulo('(ichiji teishi = pausa)', W / 2, 138, 12, '#ffb7c5');
  PAUSA.forEach((n, i) => {
    const y = 190 + i * 40, sel = i === S.pausaSel;
    if (sel) { x.fillStyle = `rgba(255,77,138,${0.3 + 0.1 * Math.sin(t / 150)})`; x.fillRect(W / 2 - 140, y - 24, 280, 34); }
    x.font = sel ? 'bold 20px monospace' : '19px monospace'; x.fillStyle = sel ? '#fff' : '#bbc';
    x.fillText((sel ? '▶ ' : '') + n, W / 2, y);
  });
  x.font = '12px monospace'; x.fillStyle = '#99a'; x.fillText('Esc o P para continuar', W / 2, H - 20);
}

function sala(t) {
  x.textAlign = 'center'; x.font = 'bold 28px sans-serif'; x.fillStyle = `hsl(${S.f * 3 % 360},100%,65%)`;
  x.fillText('対戦ロビー · SALA LAN', W / 2, 36);
  subtitulo('(taisen robī = sala de combate)', W / 2, 52, 10, '#ffb7c5');
  x.font = '12px monospace'; x.fillStyle = '#ccd';
  if (HUB.codigo) {
    x.font = 'bold 16px monospace'; x.fillStyle = '#fff';
    x.fillText(`CÓDIGO DE SALA: ${HUB.codigo}`, W / 2, 72);
  } else if (typeof location !== 'undefined' && location.host) x.fillText(`Conectado a ${location.host}`, W / 2, 70);
  for (let k = 0; k < 4; k++) {
    const cx = 100 + k * 200, oc = R.jug[k] !== null && R.jug[k] !== undefined;
    x.strokeStyle = oc ? SKINS[S.sk[k]].c : '#555'; x.setLineDash(oc ? [] : [6, 6]); x.lineWidth = 2;
    x.strokeRect(cx - 80, 82, 160, 196); x.setLineDash([]); x.lineWidth = 1;
    x.fillStyle = '#aab'; x.font = '12px monospace';
    x.fillText(`J${k + 1} · ${k % 2 === 0 ? 'IZQ' : 'DER'} · ${k < 2 ? 'atrás' : 'adelante'}`, cx, 102);
    if (oc) {
      x.save(); x.translate(cx - 20, 180); dibPala(S.sk[k], 90, t, false); x.restore();
      x.save(); x.translate(cx + 22, 180); x.rotate(t / 300); SKINS[S.sk[k]].bola(10, SKINS[S.sk[k]].c, t); x.restore();
      x.fillStyle = SKINS[S.sk[k]].c; x.font = 'bold 14px monospace'; x.fillText(SKINS[S.sk[k]].n, cx, 250);
      x.fillStyle = '#fff'; x.font = '12px monospace'; x.fillText(`${R.slot === k ? 'TÚ ' : ''}${R.host === k ? '★ anfitrión' : ''}`, cx, 268);
      if (R.via && R.via[k] && R.host !== k) { x.font = '10px monospace'; x.fillStyle = R.via[k] === 'directa' ? '#6f6' : '#fd4'; x.fillText(`conexión ${R.via[k]}`, cx, 120); }
    } else { x.fillStyle = '#666'; x.font = '13px monospace'; x.fillText('esperando...', cx, 185); }
  }
  const tunel = !HUB.codigo && typeof location !== 'undefined' && /trycloudflare\.com/.test(location.hostname);
  x.font = 'bold 14px monospace'; x.fillStyle = '#ffe680';
  const aviso = R.msg || (soyHost() && HUB.codigo ? 'Comparte el código o el enlace: los demás eligen "Unirse con código"' : '')
    || (soyHost() && tunel ? 'Consejo: el anfitrión juega con menos lag abriendo http://localhost:8081' : '');
  x.fillText(aviso, W / 2, 305);
  x.font = '13px monospace'; x.fillStyle = '#ccc';
  x.fillText('C: cambiar tu skin · W/S, ↑/↓, mando o dedo para jugar · Esc: salir', W / 2, 335);
  const n = R.jug.filter(v => v !== null).length;
  x.fillStyle = '#fff';
  x.fillText(soyHost() ? (n >= 2 ? 'Espacio: ¡empezar la partida!' : 'Esperando al menos 2 jugadores...') : (R.slot >= 0 ? 'El anfitrión inicia la partida' : ''), W / 2, 360);
}

function dibRed(t) {
  x.textAlign = 'center'; x.font = 'bold 28px sans-serif'; x.fillStyle = '#ffb7c5';
  x.fillText('オンライン · JUGAR EN RED', W / 2, 44);
  subtitulo('(onrain = en línea)', W / 2, 60, 10, '#ffb7c5');
  opcionesRed().forEach((o, i) => {
    const y = 110 + i * 46, sel = i === (S.redSel || 0);
    if (sel) { x.fillStyle = `rgba(255,77,138,${0.25 + 0.1 * Math.sin(t / 150)})`; x.fillRect(W / 2 - 220, y - 22, 440, 40); }
    x.font = sel ? 'bold 18px monospace' : '17px monospace'; x.fillStyle = sel ? '#fff' : '#bbc';
    x.fillText((sel ? '▶ ' : '') + o.t, W / 2, y);
    if (o.d) { x.font = '11px monospace'; x.fillStyle = '#ffb7c5'; x.fillText(o.d, W / 2, y + 14); }
  });
  x.font = '12px monospace'; x.fillStyle = '#99a';
  x.fillText('La conexión es directa entre navegadores; si tu red la bloquea,', W / 2, H - 52);
  x.fillText('se usa el servidor de respaldo automáticamente (si está configurado).', W / 2, H - 36);
  x.font = 'bold 13px monospace'; x.fillStyle = '#ffe680'; x.fillText(R.msg, W / 2, H - 12);
}

function draw(t) {
  x.save();
  const sh = OPC.suave ? shake * 0.3 : shake;
  if (sh) x.translate(rnd(-sh, sh) / 2, rnd(-sh, sh) / 2);
  fondo(t);
  if (S.pant === 'menu') menu(t);
  else if (S.pant === 'ruleta') dibRuleta(t);
  else if (S.pant === 'sala') sala(t);
  else if (S.pant === 'red') dibRed(t);
  else if (S.pant === 'opciones') dibOpciones(t);
  else {
    x.save(); camara(); mundo(t); x.restore();
    hud(t);
    cine(S.zoom);
    if (S.pant === 'intro') panel(cap().t, '#00e5ff', 'Espacio para empezar');
    if (S.pant === 'capfin') panel('¡Capítulo superado! +40 monedas', '#ffd400', 'Espacio para continuar');
    if (S.pant === 'derrota') panel('DERROTA', '#ff5555', 'Espacio para reintentar el capítulo');
    if (S.pant === 'fin_vs') {
      if (online()) panel(`¡Gana el equipo ${S.ganador === 0 ? 'IZQUIERDO' : 'DERECHO'}!`, SKINS[S.sk[S.ganador]].c, soyHost() ? 'Espacio: volver a la sala' : 'Esperando al anfitrión...');
      else panel(`¡Gana el Jugador ${S.ganador + 1}!`, SKINS[S.sk[S.ganador]].c, 'Espacio para volver al menú');
    }
    if (S.pant === 'fin_historia') panel('¡HISTORIA COMPLETADA!', '#ffd400', 'Espacio para volver al menú');
    if (S.pausa) dibPausa(t);
  }
  dibEfectos(true);
  if (S.pant !== 'menu' && S.pant !== 'ruleta' && S.pant !== 'sala' && S.pant !== 'opciones' && capaJuegoEncima()) {
    x.save(); camara(); dibJuego(t); x.restore();
  }
  const fl = OPC.suave ? S.flash * 0.2 : S.flash;
  if (fl > 0.01) { x.fillStyle = `rgba(255,255,255,${fl})`; x.fillRect(-30, -30, W + 60, H + 60); }
  if (S.impacto > 0 && !OPC.suave) { x.globalCompositeOperation = 'difference'; x.fillStyle = '#fff'; x.fillRect(-30, -30, W + 60, H + 60); x.globalCompositeOperation = 'source-over'; }
  x.restore();
}
