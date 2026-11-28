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
    if (e.tipo === 'flota') {
      x.globalAlpha = Math.max(0, 1 - k); x.textAlign = 'center'; x.font = 'bold 14px monospace';
      x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.8)'; x.strokeText(e.t, e.x, e.y - e.age * 0.6);
      x.fillStyle = e.c; x.fillText(e.t, e.x, e.y - e.age * 0.6); x.globalAlpha = 1; x.lineWidth = 1;
    }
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
    // Golpe de Ki armado: aura de fuego que late alrededor de la paleta.
    if (S.armado[i]) {
      x.save(); x.globalAlpha = 0.45 + 0.25 * Math.sin(t / 60); x.shadowBlur = 25; x.shadowColor = '#ff7a00';
      x.fillStyle = '#ffb347'; x.fillRect(PX[i] - 5, p[i] - 5, PW + 10, h + 10); x.restore();
    }
    x.save(); x.translate(PX[i] + PW / 2, p[i] + h / 2); x.scale(1 - S.sq[i] * 0.5, 1 + S.sq[i] * 0.3);
    dibPala(S.sk[i], h, t, t < ef.congelar[i]);
    x.restore();
    // Paleta congelada de un jugador de este dispositivo: aviso de cómo romper el hielo.
    const propia = online() ? i === R.slot : unJugador() ? i === 0 : i < 2;
    if (t < ef.congelar[i] && propia && S.pant === 'jugando') {
      const tk = nombreTecla(TECLAS[online() || unJugador() ? 0 : i].especial);
      x.textAlign = i % 2 === 0 ? 'left' : 'right'; x.font = 'bold 11px monospace';
      x.fillStyle = S.f % 20 < 10 ? '#bff4ff' : '#fff';
      x.fillText(S.ki[i] >= 50 ? `¡${tk}: rompe el hielo!` : `¡Pulsa ${tk} para romper el hielo!`, i % 2 === 0 ? PX[i] + PW + 10 : PX[i] - 10, p[i] + h / 2);
    }
    // Barra de Ki junto a la paleta (del lado del centro del campo).
    if (especialDesbloqueado(i)) {
      const bx = i % 2 === 0 ? PX[i] + PW + 4 : PX[i] - 8, k = S.ki[i] / 100, lleno = k >= 1;
      x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(bx, p[i], 4, h);
      x.fillStyle = lleno && S.f % 20 < 10 ? '#fff6a0' : '#ffb347'; x.fillRect(bx, p[i] + h * (1 - k), 4, h * k);
    }
    if (online() && i === R.slot) { x.fillStyle = '#fff'; x.font = 'bold 11px monospace'; x.textAlign = 'center'; x.fillText('TÚ', PX[i] + PW / 2, Math.max(12, p[i] - 6)); }
  }
  const turbo = t < ef.turbo;
  const niebla = S.modo === 'historia' && cap().mod === 'niebla' && b.x > 120 && b.x < W - 120;
  x.globalAlpha = niebla ? 0.08 : 1;
  x.save(); x.translate(b.x + BS / 2, b.y + BS / 2); x.rotate(S.ang);
  // Contorno oscuro + brillo: la pelota se distingue aunque pase sobre un cartel del mismo color.
  x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(0, 0, BS * 0.85, 0, Math.PI * 2); x.fill();
  if (turbo || t < S.fuegoHasta) { x.shadowBlur = 25; x.shadowColor = '#fa0'; x.fillStyle = 'rgba(255,140,0,.5)'; x.beginPath(); x.arc(0, 0, BS * (t < S.fuegoHasta ? 1.4 : 1), 0, Math.PI * 2); x.fill(); x.shadowBlur = 0; }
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
  if (S.modo === 'blitz') hudBlitz();
  else {
  x.textAlign = 'center'; x.font = 'bold 44px monospace'; x.lineWidth = 5; x.strokeStyle = '#000';
  [0, 1].forEach(i => { const px = W / 4 + i * W / 2; x.strokeText(S.s[i], px, 55); x.fillStyle = SKINS[S.sk[i]].c; x.fillText(S.s[i], px, 55); });
  x.lineWidth = 1; x.font = '12px monospace'; x.fillStyle = '#ddd';
  }
  if (S.modo !== 'blitz') [0, 1].forEach(i => {
    const px = W / 4 + i * W / 2;
    if (online()) x.fillText(i === 0 ? 'EQUIPO IZQ' : 'EQUIPO DER', px, 74);
    else if (S.modo === 'clasif') {
      const tr = i === 0 ? PROG.tr : S.rival.tr, r = rangoDe(tr);
      x.fillStyle = r.c; x.fillText(`${i === 0 ? 'Tú' : S.rival.nombre} · ${r.l} · ${tr} TR`, px, 74); x.fillStyle = '#ddd';
    }
    else if (S.modo === 'historia' && i === 1) x.fillText(`Rival nivel ${statsDe(1).nivel}`, px, 74);
    else x.fillText(S.modo === 'historia' ? `Nv ${statsDe(i).nivel} · ${monedas[i]} monedas` : `${monedas[i]} monedas`, px, 74);
  });
  x.font = '14px sans-serif';
  [0, 1].forEach(i => { x.fillStyle = SKINS[S.sk[i]].c; x.fillText(tags(i, t), W / 4 + i * W / 2, 94); });
  if (t < ef.turbo) { x.font = '16px sans-serif'; x.fillStyle = '#fa0'; x.textAlign = 'center'; x.fillText('速 TURBO', W / 2, S.modo === 'blitz' ? 62 : 40); }
  // Velocidad de la pelota en los modos rápidos (sube con cada golpe y con el tiempo).
  if (modoRapido() && S.pant === 'jugando' && b) {
    const v = Math.abs(b.vx) / 6;
    x.textAlign = 'left'; x.font = 'bold 12px monospace'; x.fillStyle = v >= 2.5 ? '#ff5555' : v >= 1.8 ? '#ffb347' : '#ccd';
    x.fillText(`VEL x${v.toFixed(1)}`, 12, H - 12);
  }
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
  if (S.modo === 'clasif') { x.font = '12px monospace'; x.fillStyle = '#ccd'; x.fillText(`CLASIFICATORIA · a ${META_CLASIF} puntos`, W / 2, 18); }
  // Rally en curso (golpes seguidos del punto).
  if (S.pant === 'jugando' && S.rally >= 3) {
    x.textAlign = 'center'; x.font = `bold ${14 + Math.min(10, S.rally / 3)}px monospace`;
    x.fillStyle = S.rally >= 20 ? '#ff4dd2' : S.rally >= 10 ? '#ff9ee0' : '#fff';
    x.fillText(`RALLY ${S.rally}`, W / 2, H - 14);
  }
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
