// Ruleta con monedas ficticias: rojo y negro pagan x2, oro paga x10.
const SEG = 15, SEGS = Array.from({ length: SEG }, (_, k) => k === 0 ? 'oro' : (k % 2 ? 'rojo' : 'negro'));
const PAGO = { rojo: 2, negro: 2, oro: 10 };
const COLR = { rojo: '#d0213a', negro: '#1b1b2a', oro: '#ffc400' };
const TECLAS_RULETA = [{ mas: 'w', menos: 's', rojo: 'q', negro: 'e', oro: 'r' }, { mas: 'arrowup', menos: 'arrowdown', rojo: 'u', negro: 'i', oro: 'o' }];
const clampApuesta = (a, i) => Math.max(Math.min(10, monedas[i]), Math.min(monedas[i], a));
const segmentoArriba = ang => Math.floor(((((-Math.PI / 2 - ang) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2 / SEG)) % SEG;

function abrirRuleta() {
  S.pant = 'ruleta'; parts = []; efectos = [];
  const Ru = S.rul; Ru.msg = ['', ''];
  for (let i = 0; i < 2; i++) if (monedas[i] < 10) { monedas[i] += 50; Ru.msg[i] = 'El sensei te prestó 50'; }
  Ru.apuesta = Ru.apuesta.map(clampApuesta);
  guardar();
}
function teclaRuleta(k, ok) {
  const Ru = S.rul;
  if (Ru.girando) return;
  if (k === 'escape') { S.pant = 'menu'; return; }
  TECLAS_RULETA.forEach((c, i) => {
    if (k === c.mas) Ru.apuesta[i] += 10;
    if (k === c.menos) Ru.apuesta[i] -= 10;
    ['rojo', 'negro', 'oro'].forEach(col => { if (k === c[col]) { Ru.eleccion[i] = Ru.eleccion[i] === col ? null : col; sonido('menu'); } });
    Ru.apuesta[i] = clampApuesta(Ru.apuesta[i], i);
  });
  if (ok) girar();
}
function girar() {
  const Ru = S.rul;
  Ru.jug = [0, 1].map(i => !!Ru.eleccion[i] && Ru.apuesta[i] > 0 && Ru.apuesta[i] <= monedas[i]);
  if (!Ru.jug[0] && !Ru.jug[1]) { Ru.msg = ['Elige un color', 'Elige un color']; return; }
  Ru.jug.forEach((j, i) => { if (j) monedas[i] -= Ru.apuesta[i]; });
  Ru.vel = rnd(0.3, 0.45); Ru.girando = true; Ru.res = null; Ru.msg = ['', ''];
  kanji('運命!', '#ffc400');
}
function girarRuleta() {
  const Ru = S.rul;
  if (!Ru.girando) return;
  Ru.ang += Ru.vel; Ru.vel *= 0.98;
  const sg = segmentoArriba(Ru.ang);
  if (sg !== Ru.segPrev) { Ru.segPrev = sg; sonido('tic'); }
  if (Ru.vel >= 0.0015) return;
  Ru.girando = false;
  Ru.res = SEGS[sg];
  let alguno = false;
  Ru.jug.forEach((j, i) => {
    if (!j) return;
    if (Ru.eleccion[i] === Ru.res) {
      const g = Ru.apuesta[i] * PAGO[Ru.res];
      monedas[i] += g; Ru.msg[i] = `¡Ganaste ${g}!`; alguno = true;
      boom(i === 0 ? 110 : W - 110, 200, null, 60, { v: 6 });
    } else Ru.msg[i] = `Perdiste ${Ru.apuesta[i]}`;
  });
  if (Ru.res === 'oro' && alguno) { kanji('大当たり!!', '#ffc400'); S.flash = 0.8; sonido('fanfarria'); }
  else if (alguno) { kanji('勝利!', '#ffffff'); sonido('fanfarria'); }
  else { kanji('残念...', '#88aaff'); sonido('perder'); }
  Ru.apuesta = Ru.apuesta.map(clampApuesta);
  guardar();
}

function dibRuleta() {
  const Ru = S.rul, cx = W / 2, cy = H / 2 + 15, rad = 130, seg = Math.PI * 2 / SEG;
  if (Ru.girando) lineasVel(cx, cy, Math.min(1, Ru.vel * 3));
  x.fillStyle = '#5a2d0c'; x.beginPath(); x.arc(cx, cy, rad + 14, 0, Math.PI * 2); x.fill();
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * Math.PI * 2, on = (k + Math.floor(S.f / (Ru.girando ? 3 : 12))) % 2 === 0;
    x.fillStyle = on ? '#fff6a0' : '#553'; x.beginPath(); x.arc(cx + Math.cos(a) * (rad + 7), cy + Math.sin(a) * (rad + 7), 3.5, 0, Math.PI * 2); x.fill();
  }
  for (let k = 0; k < SEG; k++) {
    const a0 = Ru.ang + k * seg;
    x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, rad, a0, a0 + seg); x.closePath();
    x.fillStyle = COLR[SEGS[k]]; x.fill(); x.strokeStyle = '#ffd'; x.stroke();
    x.save(); x.translate(cx, cy); x.rotate(a0 + seg / 2);
    x.fillStyle = SEGS[k] === 'oro' ? '#000' : '#fff'; x.font = 'bold 12px monospace'; x.textAlign = 'right';
    x.fillText(SEGS[k] === 'oro' ? 'x10' : 'x2', rad - 8, 4); x.restore();
  }
  x.beginPath(); x.arc(cx, cy, 22, 0, Math.PI * 2); x.fillStyle = '#ffc400'; x.fill();
  x.fillStyle = '#000'; x.font = 'bold 18px sans-serif'; x.textAlign = 'center'; x.fillText('運', cx, cy + 4);
  x.font = 'bold 7px monospace'; x.fillText('suerte', cx, cy + 14);
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(cx - 10, cy - rad - 22); x.lineTo(cx + 10, cy - rad - 22); x.lineTo(cx, cy - rad + 4); x.closePath(); x.fill();
  x.font = 'bold 28px sans-serif'; x.fillStyle = `hsl(${S.f * 4 % 360},100%,65%)`; x.fillText('ルーレット · RULETA', W / 2, 32);
  subtitulo('(rūretto = ruleta)', W / 2, 48, 10, '#ffb7c5');
  for (let i = 0; i < 2; i++) {
    const px = i === 0 ? 110 : W - 110, e = Ru.eleccion[i];
    x.textAlign = 'center'; x.fillStyle = SKINS[S.sk[i]].c; x.font = 'bold 16px monospace'; x.fillText(`J${i + 1}`, px, 110);
    x.font = '14px monospace'; x.fillStyle = '#fff';
    x.fillText(`${monedas[i]} monedas`, px, 135); x.fillText(`Apuesta: ${Ru.apuesta[i]}`, px, 160);
    x.font = '12px monospace'; x.fillStyle = '#ccc'; x.fillText(e ? `Apuesta a ${e.toUpperCase()}` : 'Elige un color:', px, 192);
    const c = TECLAS_RULETA[i], libre = !Ru.girando;
    boton('−', px - 78, 155, 26, () => tecla(c.menos), '#ff4d8a', 24, libre);
    boton('+', px + 78, 155, 26, () => tecla(c.mas), '#ff4d8a', 24, libre);
    ['rojo', 'negro', 'oro'].forEach((col, k) => boton(col.toUpperCase(), px + (k - 1) * 62, 222, 58, () => tecla(c[col]), COLR[col] === '#1b1b2a' ? '#555' : COLR[col], 26, libre));
    x.textAlign = 'center'; x.fillStyle = '#ffe680'; x.font = 'bold 14px monospace'; x.fillText(Ru.msg[i], px, 258);
    x.fillStyle = '#99a'; x.font = '10px monospace';
    x.fillText(i === 0 ? 'Teclado: W/S apuesta · Q E R color' : 'Teclado: ↑/↓ apuesta · U I O color', px, 280);
  }
  if (!Ru.girando) zona(cx - rad, cy - rad, rad * 2, rad * 2, () => tecla(' '));
  boton('Salir', 60, 30, 90, () => tecla('escape'), '#ff4d8a', 30, !Ru.girando);
  x.textAlign = 'center'; x.font = '13px monospace'; x.fillStyle = '#ccc';
  x.fillText(Ru.girando ? 'Girando...' : (Ru.res ? `Salió: ${Ru.res.toUpperCase()} · toca la ruleta o Espacio para otra vez` : 'Toca la ruleta o pulsa Espacio para girar'), W / 2, H - 8);
  dibParticulas();
}
