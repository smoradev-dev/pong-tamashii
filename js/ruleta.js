// Ruleta del jugador principal (J1) con monedas ficticias: rojo y negro pagan x2, oro paga x10.
const SEG = 15, SEGS = Array.from({ length: SEG }, (_, k) => k === 0 ? 'oro' : (k % 2 ? 'rojo' : 'negro'));
const PAGO = { rojo: 2, negro: 2, oro: 10 };
const COLR = { rojo: '#d0213a', negro: '#1b1b2a', oro: '#ffc400' };
// Cualquiera de los dos juegos de teclas controla la apuesta de J1.
const TECLAS_RULETA = { mas: ['w', 'arrowup'], menos: ['s', 'arrowdown'], rojo: ['q', 'u'], negro: ['e', 'i'], oro: ['r', 'o'] };
const clampApuesta = a => Math.max(Math.min(10, monedas[0]), Math.min(monedas[0], a));
const segmentoArriba = ang => Math.floor(((((-Math.PI / 2 - ang) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2 / SEG)) % SEG;

function abrirRuleta() {
  S.pant = 'ruleta'; parts = []; efectos = [];
  const Ru = S.rul; Ru.msg = '';
  if (monedas[0] < 10) { monedas[0] += 50; Ru.msg = 'El sensei te prestó 50 monedas'; }
  Ru.apuesta = clampApuesta(typeof Ru.apuesta === 'number' ? Ru.apuesta : 10);
  if (Array.isArray(Ru.eleccion)) Ru.eleccion = null;
  guardar();
}
function cambiarApuesta(d) { const Ru = S.rul; Ru.apuesta = clampApuesta(Ru.apuesta + d); sonido('menu'); }
function elegirColor(col) { const Ru = S.rul; Ru.eleccion = Ru.eleccion === col ? null : col; sonido('menu'); }
function teclaRuleta(k, ok) {
  if (S.rul.girando) return;
  if (k === 'escape') { S.pant = 'menu'; return; }
  if (TECLAS_RULETA.mas.includes(k)) cambiarApuesta(10);
  if (TECLAS_RULETA.menos.includes(k)) cambiarApuesta(-10);
  ['rojo', 'negro', 'oro'].forEach(col => { if (TECLAS_RULETA[col].includes(k)) elegirColor(col); });
  if (ok) girar();
}
function girar() {
  const Ru = S.rul;
  if (!Ru.eleccion) { Ru.msg = 'Primero elige un color'; return; }
  if (Ru.apuesta <= 0 || Ru.apuesta > monedas[0]) { Ru.msg = 'No tienes monedas suficientes'; return; }
  monedas[0] -= Ru.apuesta; Ru.enJuego = Ru.apuesta;
  Ru.vel = rnd(0.3, 0.45); Ru.girando = true; Ru.res = null; Ru.msg = '';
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
  if (Ru.eleccion === Ru.res) {
    const g = Ru.enJuego * PAGO[Ru.res];
    monedas[0] += g; Ru.msg = `¡Ganaste ${g} monedas!`;
    boom(130, 200, null, 60, { v: 6 });
    if (Ru.res === 'oro') { kanji('大当たり!!', '#ffc400'); S.flash = 0.8; } else kanji('勝利!', '#ffffff');
    sonido('fanfarria');
  } else { Ru.msg = `Perdiste ${Ru.enJuego} monedas`; kanji('残念...', '#88aaff'); sonido('perder'); }
  Ru.apuesta = clampApuesta(Ru.apuesta);
  guardar();
}

function dibRuleta() {
  const Ru = S.rul, cx = W / 2 + 90, cy = H / 2 + 15, rad = 130, seg = Math.PI * 2 / SEG, libre = !Ru.girando;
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
  if (libre) zona(cx - rad, cy - rad, rad * 2, rad * 2, () => tecla(' '));

  // Panel de apuesta del jugador principal.
  const px = 170;
  x.font = 'bold 26px sans-serif'; x.fillStyle = `hsl(${S.f * 4 % 360},100%,65%)`; x.textAlign = 'center';
  x.fillText('ルーレット · RULETA', px, 52);
  subtitulo('(rūretto = ruleta)', px, 68, 10, '#ffb7c5');
  x.font = 'bold 16px monospace'; x.fillStyle = SKINS[S.sk[0]].c; x.fillText(`${monedas[0]} monedas`, px, 104);
  x.font = '14px monospace'; x.fillStyle = '#fff'; x.fillText(`Apuesta: ${Ru.apuesta}`, px, 142);
  boton('−10', px - 92, 137, 46, () => cambiarApuesta(-10), '#ff4d8a', 26, libre);
  boton('+10', px + 92, 137, 46, () => cambiarApuesta(10), '#ff4d8a', 26, libre);
  x.textAlign = 'center'; x.font = '12px monospace'; x.fillStyle = '#ccc';
  x.fillText(Ru.eleccion ? `Apuestas a ${Ru.eleccion.toUpperCase()} (paga x${PAGO[Ru.eleccion]})` : 'Elige un color:', px, 180);
  ['rojo', 'negro', 'oro'].forEach((col, k) => {
    const bx = px + (k - 1) * 82, sel = Ru.eleccion === col;
    boton((sel ? '✓ ' : '') + col.toUpperCase(), bx, 208, 76, () => elegirColor(col), col === 'negro' ? '#666' : COLR[col], 30, libre);
  });
  boton(Ru.girando ? 'Girando...' : '¡GIRAR!', px, 262, 200, () => tecla(' '), '#ffc400', 38, libre && !!Ru.eleccion);
  x.textAlign = 'center'; x.font = 'bold 14px monospace'; x.fillStyle = '#ffe680'; x.fillText(Ru.msg || '', px, 305);
  x.font = '10px monospace'; x.fillStyle = '#99a';
  x.fillText('Teclado: W/S o ↑/↓ apuesta · Q E R color · Espacio gira', px, 336);
  x.fillText(Ru.res && !Ru.girando ? `Último resultado: ${Ru.res.toUpperCase()}` : 'Las monedas son ficticias', px, 352);
  boton('Volver', 60, 380, 90, () => tecla('escape'), '#ff4d8a', 28, libre);
  dibParticulas();
}
