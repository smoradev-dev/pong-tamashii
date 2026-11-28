// Progreso que engancha (idea tomada de juegos competitivos como TETR.IO):
//  - Clasificatoria: partidas cortas contra rivales de tu nivel, con rating (TR) y rangos de D a X.
//  - Retos diarios: 3 objetivos nuevos cada día con premio.
//  - Rally y récords personales.
// Todo pertenece al jugador principal (J1) y se guarda en el navegador.

const RANGOS = [
  ['D', 0, '#8a7f8d'], ['D+', 850, '#a07fb0'], ['C-', 925, '#6a8fd6'], ['C', 1000, '#4f7cff'], ['C+', 1075, '#3d9bff'],
  ['B-', 1150, '#2ec4c4'], ['B', 1225, '#2ed47a'], ['B+', 1300, '#7ad42e'], ['A-', 1375, '#d4c22e'], ['A', 1450, '#ffb02e'],
  ['A+', 1525, '#ff7a2e'], ['S-', 1600, '#ff4d6d'], ['S', 1675, '#ff2e9b'], ['S+', 1750, '#d42eff'], ['SS', 1850, '#a64dff'], ['X', 2000, '#ffffff'],
];
const rangoDe = tr => { let r = RANGOS[0]; RANGOS.forEach(q => { if (tr >= q[1]) r = q; }); return { l: r[0], min: r[1], c: r[2] }; };
const siguienteRango = tr => { const q = RANGOS.find(r => r[1] > tr); return q ? { l: q[0], min: q[1], c: q[2] } : null; };
const META_CLASIF = 3;
const metaPartida = () => S.modo === 'clasif' ? META_CLASIF : META;

let PROG = Object.assign({ tr: 1000, mejorTR: 1000, jugadas: 0, ganadas: 0, racha: 0, mejorRacha: 0, rallyMax: 0, blitzMejor: 0, retos: null }, leerLS('pong_progreso', {}));
const guardarProg = () => guardarLS('pong_progreso', PROG);

/* ---------- Insignia de rango ---------- */
function insignia(r, cx, cy, tam) {
  x.save(); x.translate(cx, cy);
  x.beginPath();
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(Math.cos(a) * tam, Math.sin(a) * tam); }
  x.closePath();
  x.fillStyle = 'rgba(0,0,0,.6)'; x.fill();
  x.shadowBlur = r.l === 'X' ? 25 : 12; x.shadowColor = r.c; x.strokeStyle = r.c; x.lineWidth = tam / 8; x.stroke();
  x.shadowBlur = 0; x.lineWidth = 1;
  x.fillStyle = r.c; x.textAlign = 'center'; x.font = `bold ${Math.round(tam * (r.l.length > 1 ? 0.8 : 1))}px sans-serif`;
  x.fillText(r.l, 0, tam * 0.35);
  x.restore();
}

/* ---------- Clasificatoria ---------- */
const NOMBRES = ['Yuki', 'Haru', 'Ren', 'Sora', 'Kaito', 'Mei', 'Aoi', 'Riku', 'Hana', 'Takumi', 'Nao', 'Kira', 'Shin', 'Emi', 'Daichi', 'Rin'];
function buscarRival() {
  S.modo = 'clasif'; setActivo([true, true, false, false]);
  const tr = Math.max(600, Math.round(PROG.tr + rnd(-70, 70)));
  const nivel = Math.max(1, Math.min(20, Math.round((tr - 700) / 70)));
  S.rival = {
    nombre: pick(NOMBRES), tr, nivel,
    ia: Math.max(2.5, Math.min(9.5, 2.5 + (tr - 700) * 0.005)),
    stats: { nivel, fue: Math.min(5, Math.floor(nivel / 4)), agi: 0, tam: Math.min(5, Math.floor(nivel / 5)), esp: Math.min(5, Math.floor(nivel / 4)), sue: 0 },
    sk: Math.floor(Math.random() * SKINS.length), pelo: `hsl(${Math.floor(rnd(0, 360))},55%,40%)`, ojos: `hsl(${Math.floor(rnd(0, 360))},70%,40%)`,
  };
  if (S.skRival === undefined) S.skRival = S.sk[1];   // la paleta del rival usa su skin; al volver al menú se restaura la de J2
  S.sk[1] = S.rival.sk;
  S.pant = 'buscando'; S.buscT = 0; parts = []; efectos = [];
  sonido('menu');
}
function tickProgreso() {
  if ((S.pant === 'menu' || S.pant === 'submenu') && S.skRival !== undefined) { S.sk[1] = S.skRival; S.skRival = undefined; }
  if (S.pant === 'buscando' && ++S.buscT >= 80) { S.pant = 'vs'; S.buscT = 0; sonido('cine'); }
  else if (S.pant === 'vs' && ++S.buscT >= 150) jugar();
}
function finClasif(gane) {
  const esperado = 1 / (1 + Math.pow(10, (S.rival.tr - PROG.tr) / 400));
  const delta = Math.round(40 * ((gane ? 1 : 0) - esperado)) || (gane ? 1 : -1);
  const antes = rangoDe(PROG.tr), trAntes = PROG.tr;
  PROG.tr = Math.max(0, PROG.tr + delta); PROG.jugadas++;
  if (gane) { PROG.ganadas++; PROG.racha++; } else PROG.racha = 0;
  PROG.mejorRacha = Math.max(PROG.mejorRacha, PROG.racha); PROG.mejorTR = Math.max(PROG.mejorTR, PROG.tr);
  const ahora = rangoDe(PROG.tr), monedasG = gane ? ganar(0, 20) : 0, xp = darXP(0, gane ? 40 : 15);
  S.clasif = { gane, delta, antes, ahora, trAntes, monedas: monedasG, xp, t0: S.f };
  if (ahora.l !== antes.l) { if (PROG.tr > trAntes) { kanji('昇格!', ahora.c); sonido('fanfarria'); } else kanji('降格...', ahora.c); }
  else if (gane && PROG.racha >= 3) fx({ tipo: 'flota', t: `¡Racha de ${PROG.racha} victorias!`, x: W / 2, y: 90, c: '#ffd400', dur: 120 });
  guardarProg();
  evento('clasif');
  if (gane) evento('gana');
  S.pant = 'fin_clasif';
}

function pantallaBuscando(t) {
  x.textAlign = 'center'; x.font = 'bold 26px sans-serif'; x.fillStyle = '#fff'; x.fillText('Buscando rival...', W / 2, 120);
  subtitulo('(対戦相手を探しています)', W / 2, 140, 11, '#ffb7c5');
  for (let k = 0; k < 12; k++) {
    const a = t / 200 + k * Math.PI / 6;
    x.globalAlpha = (k + 1) / 12; x.fillStyle = '#ff4d8a';
    x.beginPath(); x.arc(W / 2 + Math.cos(a) * 40, 230 + Math.sin(a) * 40, 6, 0, Math.PI * 2); x.fill();
  }
  x.globalAlpha = 1;
  insignia(rangoDe(PROG.tr), W / 2, 230, 26);
  x.font = '13px monospace'; x.fillStyle = '#ccd'; x.fillText(`Tu rating: ${PROG.tr} TR`, W / 2, 310);
  boton('Cancelar', W / 2, 350, 120, () => tecla('escape'));
}

function pantallaVs(t) {
  const r = S.rival, yo = rangoDe(PROG.tr), el = rangoDe(r.tr), k = Math.min(1, S.buscT / 20);
  // Franjas diagonales que entran desde los lados (cut-in anime).
  x.save(); x.globalAlpha = 0.85;
  const lw = (W / 2 - 20) * k;
  x.fillStyle = SKINS[S.sk[0]].c; x.beginPath(); x.moveTo(0, 60); x.lineTo(lw + 30, 60); x.lineTo(lw - 30, 340); x.lineTo(0, 340); x.fill();
  x.fillStyle = SKINS[r.sk].c; x.beginPath(); x.moveTo(W, 60); x.lineTo(W - lw + 30, 60); x.lineTo(W - lw - 30, 340); x.lineTo(W, 340); x.fill();
  x.restore();
  x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 60, W, 280);
  // Tú
  insignia(yo, 150, 150, 34);
  x.textAlign = 'center'; x.font = 'bold 22px monospace'; x.fillStyle = '#fff'; x.fillText('TÚ', 150, 225);
  x.font = '14px monospace'; x.fillStyle = yo.c; x.fillText(`${yo.l} · ${PROG.tr} TR`, 150, 250);
  // Rival
  cara(W - 150, 145, r.pelo, r.ojos);
  x.font = 'bold 22px monospace'; x.fillStyle = '#fff'; x.fillText(r.nombre.toUpperCase(), W - 150, 225);
  x.font = '14px monospace'; x.fillStyle = el.c; x.fillText(`${el.l} · ${r.tr} TR`, W - 150, 250);
  // VS
  const sc = 1 + Math.max(0, 1 - S.buscT / 12) * 2;
  x.save(); x.translate(W / 2, 205); x.scale(sc, sc); x.rotate(-0.1);
  x.font = 'bold 72px sans-serif'; x.lineWidth = 8; x.strokeStyle = '#000'; x.strokeText('VS', 0, 0); x.fillStyle = '#ffd400'; x.fillText('VS', 0, 0);
  x.restore(); x.lineWidth = 1;
  x.font = '12px monospace'; x.fillStyle = '#ccd'; x.textAlign = 'center';
  x.fillText(`Primero en llegar a ${META_CLASIF} puntos · toca o pulsa Espacio para empezar ya`, W / 2, 330);
  x.fillStyle = '#ff4d8a'; x.fillRect(W / 2 - 150, 360, 300 * Math.min(1, S.buscT / 150), 4);
  zona(0, 0, W, H, () => tecla('enter'));
}

function pantallaFinClasif(t) {
  const c = S.clasif, k = Math.min(1, (S.f - c.t0) / 60), trVisto = Math.round(c.trAntes + (PROG.tr - c.trAntes) * k);
  x.fillStyle = 'rgba(0,0,0,0.85)'; x.fillRect(80, 60, W - 160, 290);
  x.strokeStyle = c.gane ? '#7dffb0' : '#ff5555'; x.lineWidth = 3; x.strokeRect(80, 60, W - 160, 290); x.lineWidth = 1;
  x.textAlign = 'center'; x.font = 'bold 30px sans-serif'; x.fillStyle = c.gane ? '#7dffb0' : '#ff7777';
  x.fillText(c.gane ? '勝利 · ¡VICTORIA!' : '敗北 · DERROTA', W / 2, 100);
  subtitulo(c.gane ? '(shōri = victoria)' : '(haiboku = derrota)', W / 2, 116, 10);
  const r = rangoDe(trVisto);
  insignia(r, W / 2, 175, 38);
  x.font = 'bold 24px monospace'; x.fillStyle = '#fff'; x.fillText(`${trVisto} TR`, W / 2, 240);
  x.font = 'bold 18px monospace'; x.fillStyle = c.delta >= 0 ? '#7dffb0' : '#ff7777';
  x.fillText(`${c.delta >= 0 ? '+' : ''}${c.delta} TR`, W / 2, 264);
  const sig = siguienteRango(PROG.tr);
  if (sig) {
    const fr = (PROG.tr - c.ahora.min) / (sig.min - c.ahora.min);
    x.fillStyle = '#223'; x.fillRect(W / 2 - 120, 276, 240, 6); x.fillStyle = sig.c; x.fillRect(W / 2 - 120, 276, 240 * fr, 6);
    x.font = '11px monospace'; x.fillStyle = '#aab'; x.fillText(`${sig.min - PROG.tr} TR para ${sig.l}`, W / 2, 296);
  }
  x.font = '12px monospace'; x.fillStyle = '#ccd';
  x.fillText(`+${c.xp} XP${c.monedas ? ` · +${c.monedas} monedas` : ''} · racha ${PROG.racha} · ${PROG.ganadas}/${PROG.jugadas} ganadas`, W / 2, 318);
  boton('Otra partida', W / 2 - 80, 336, 150, () => tecla('enter'), '#7dffb0', 30);
  boton('Menú', W / 2 + 80, 336, 110, () => tecla('escape'), '#ff4d8a', 30);
}

/* ---------- Retos diarios ---------- */
const RETOS_POOL = [
  { id: 'gana', t: n => `Gana ${n} partidas`, n: [2, 3] },
  { id: 'goles', t: n => `Anota ${n} goles`, n: [10, 15] },
  { id: 'ki', t: n => `Usa ${n} Golpes de Ki`, n: [2, 4] },
  { id: 'rally', t: n => `Logra un rally de ${n}`, n: [12, 20], max: true },
  { id: 'poderes', t: n => `Recoge ${n} poderes`, n: [4, 6] },
  { id: 'clasif', t: n => `Juega ${n} clasificatorias`, n: [2, 3] },
  { id: 'capitulo', t: () => 'Supera un capítulo de la historia', n: [1] },
  { id: 'blitz', t: n => `Haz ${n} puntos en Blitz`, n: [2000, 3500], max: true },
];
const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function retosDeHoy() {
  if (!PROG.retos || PROG.retos.fecha !== hoy()) {
    const pool = RETOS_POOL.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    PROG.retos = { fecha: hoy(), bono: false, lista: pool.map(r => ({ id: r.id, meta: pick(r.n), prog: 0, hecho: false })) };
    guardarProg();
  }
  return PROG.retos;
}
// Suma progreso a los retos del día. En red no cuentan (cada dispositivo guarda su propio progreso).
function evento(id, n = 1) {
  if (online()) return;
  const rd = retosDeHoy();
  rd.lista.forEach(r => {
    if (r.id !== id || r.hecho) return;
    const def = RETOS_POOL.find(q => q.id === id);
    r.prog = def.max ? Math.max(r.prog, n) : r.prog + n;
    if (r.prog >= r.meta) { r.prog = r.meta; r.hecho = true; premioReto(def.t(r.meta)); }
  });
  if (!rd.bono && rd.lista.every(r => r.hecho)) {
    rd.bono = true; monedas[0] += 100; guardar();
    fx({ tipo: 'flota', t: '¡Todos los retos de hoy! +100 monedas', x: W / 2, y: H / 2 + 60, c: '#ffd400', dur: 160 });
  }
  guardarProg();
}
function premioReto(txt) {
  monedas[0] += 60; guardar(); darXP(0, 50);
  kanji('達成!', '#ffd400');
  fx({ tipo: 'flota', t: `Reto cumplido: ${txt} · +60 monedas`, x: W / 2, y: H / 2 + 30, c: '#ffd400', dur: 150 });
  sonido('fanfarria');
}

/* ---------- Rally y récords ---------- */
// Cada golpe suma al rally del punto. Cada 10 golpes hay aviso, y desde el 10 cada golpe da XP extra.
function contarRally() {
  S.rally++;
  if (online()) return;
  if (S.rally >= 10 && S.rally % 10 === 0) { fx({ tipo: 'flota', t: `¡RALLY ${S.rally}!`, x: W / 2, y: 118, c: '#ff9ee0', dur: 70 }); sonido('poder'); }
  if (S.rally > 10 && jugadorDeEquipo(0) !== null) darXP(0, 1);
}
function cerrarRally() {
  if (!online() && S.rally > PROG.rallyMax) {
    if (PROG.rallyMax >= 5) { kanji('新記録!', '#ffd400'); fx({ tipo: 'flota', t: `¡Nuevo récord de rally: ${S.rally}!`, x: W / 2, y: 175, c: '#ffd400', dur: 120 }); }
    PROG.rallyMax = S.rally; guardarProg();
  }
  evento('rally', S.rally);
  S.rally = 0;
}

/* ---------- Paneles del menú principal ---------- */
function panelClasifMenu() {
  const r = rangoDe(PROG.tr), sig = siguienteRango(PROG.tr);
  rrect(14, 118, 200, 200, 10); x.fillStyle = 'rgba(0,0,0,.4)'; x.fill(); x.strokeStyle = r.c; x.stroke();
  x.textAlign = 'center'; x.font = 'bold 12px monospace'; x.fillStyle = '#ccd'; x.fillText('CLASIFICATORIA', 114, 138);
  insignia(r, 114, 182, 30);
  x.font = 'bold 18px monospace'; x.fillStyle = '#fff'; x.fillText(`${PROG.tr} TR`, 114, 240);
  if (sig) {
    const fr = (PROG.tr - r.min) / (sig.min - r.min);
    x.fillStyle = '#223'; x.fillRect(44, 250, 140, 5); x.fillStyle = sig.c; x.fillRect(44, 250, 140 * fr, 5);
    x.font = '10px monospace'; x.fillStyle = '#99a'; x.fillText(`${sig.min - PROG.tr} TR para ${sig.l}`, 114, 268);
  }
  x.font = '11px monospace'; x.fillStyle = '#ccd';
  x.fillText(`Ganadas ${PROG.ganadas}/${PROG.jugadas} · racha ${PROG.racha}`, 114, 288);
  x.fillText(`Mejor: ${PROG.mejorTR} TR · rally ${PROG.rallyMax}`, 114, 305);
  zona(14, 118, 200, 200, () => { S.sub = 'historia'; buscarRival(); });
}
function panelRetosMenu() {
  const rd = retosDeHoy();
  rrect(586, 118, 200, 200, 10); x.fillStyle = 'rgba(0,0,0,.4)'; x.fill(); x.strokeStyle = '#ffd400'; x.stroke();
  x.textAlign = 'center'; x.font = 'bold 12px monospace'; x.fillStyle = '#ffd400'; x.fillText('RETOS DE HOY', 686, 138);
  rd.lista.forEach((r, i) => {
    const y = 162 + i * 46, def = RETOS_POOL.find(q => q.id === r.id);
    x.textAlign = 'left'; x.font = '11px monospace'; x.fillStyle = r.hecho ? '#7dffb0' : '#fff';
    x.fillText((r.hecho ? '✓ ' : '') + def.t(r.meta), 598, y);
    x.fillStyle = '#223'; x.fillRect(598, y + 8, 176, 5); x.fillStyle = r.hecho ? '#7dffb0' : '#ffd400'; x.fillRect(598, y + 8, 176 * r.prog / r.meta, 5);
    x.textAlign = 'right'; x.font = '10px monospace'; x.fillStyle = '#99a'; x.fillText(`${r.prog}/${r.meta} · +60`, 774, y + 26);
  });
  const d = new Date(), resto = 24 * 60 - (d.getHours() * 60 + d.getMinutes());
  x.textAlign = 'center'; x.font = '10px monospace'; x.fillStyle = '#99a';
  x.fillText(rd.bono ? '¡Todos cumplidos! Vuelve mañana' : `Nuevos retos en ${Math.floor(resto / 60)} h ${resto % 60} min`, 686, 306);
}

/* ---------- Blitz: 2 minutos, la pelota cada vez más rápida ---------- */
// Cada golpe tuyo da puntos y sube el combo; cada 3 goles tuyos sube el nivel (pelota e IA más rápidas).
// Recibir un gol corta el combo. R reinicia al instante, como en TETR.IO.
const BLITZ_TICKS = 120 * 60;
const modoRapido = () => S.modo === 'blitz' || S.modo === 'clasif';
const multCombo = () => 1 + Math.floor(S.bz.combo / 5) * 0.5;
function iniciarBlitz() {
  S.modo = 'blitz'; setActivo([true, true, false, false]);
  if (S.skRival === undefined) S.skRival = S.sk[1];
  S.sk[1] = (S.sk[0] + 3) % SKINS.length;
  S.bz = { resto: BLITZ_TICKS, puntos: 0, nivel: 1, combo: 0, goles: 0 };
  jugar();
}
// Velocidad con la que sale la pelota en cada saque.
const velSaque = () => S.modo === 'blitz' ? 6.5 + (S.bz.nivel - 1) * 0.9 : 6;
// Tope de velocidad: más alto en los modos rápidos.
const topeVel = st => (modoRapido() ? 18 + (S.modo === 'blitz' ? S.bz.nivel : 0) : 14) + st.fue;
function sumarBlitz(n, px, py) { S.bz.puntos += n; fx({ tipo: 'flota', t: `+${n}`, x: px, y: py, c: '#ffe066', dur: 40 }); }
function blitzGolpe(i) {
  if (i !== 0) return;
  S.bz.combo++;
  sumarBlitz(Math.round(10 * S.bz.nivel * multCombo()), PX[0] + 50, p[0]);
  if (S.bz.combo % 10 === 0) fx({ tipo: 'flota', t: `COMBO ${S.bz.combo} · x${multCombo()}`, x: W / 2, y: 140, c: '#ff9ee0', dur: 70 });
}
function blitzGol(eq) {
  if (eq === 0) {
    sumarBlitz(Math.round(100 * S.bz.nivel * multCombo()), W - 130, H / 2);
    S.bz.goles++;
    if (S.bz.goles % 3 === 0) {
      S.bz.nivel++;
      fx({ tipo: 'flota', t: `¡NIVEL ${S.bz.nivel}! La pelota acelera`, x: W / 2, y: 160, c: '#ff9ee0', dur: 110 });
      sonido('fanfarria');
    }
  } else {
    if (S.bz.combo >= 5) fx({ tipo: 'flota', t: `Combo perdido (${S.bz.combo})`, x: W / 2, y: 160, c: '#ff7777', dur: 80 });
    S.bz.combo = 0;
  }
}
function tickBlitz() {
  if (S.modo !== 'blitz' || S.pant !== 'jugando' || S.pausa) return;
  S.bz.resto--;
  if (S.bz.resto <= 0) return finBlitz();
  if (S.bz.resto <= 600 && S.bz.resto % 60 === 0) sonido('tic');
}
function finBlitz() {
  const pts = S.bz.puntos, record = pts > PROG.blitzMejor && pts > 0, antes = PROG.blitzMejor;
  if (record) PROG.blitzMejor = pts;
  const xp = darXP(0, Math.max(10, Math.floor(pts / 40))), m = ganar(0, Math.floor(pts / 100));
  S.blitzRes = { pts, record, antes, xp, m, nivel: S.bz.nivel, t0: S.f };
  if (record) kanji('新記録!', '#ffd400');
  guardarProg(); evento('blitz', pts); evento('goles', 0);
  S.pant = 'fin_blitz'; S.cine = false; sonido('fanfarria');
}

function hudBlitz() {
  const s = Math.ceil(S.bz.resto / 60), mm = Math.floor(s / 60), ss = String(s % 60).padStart(2, '0');
  x.textAlign = 'center'; x.font = 'bold 34px monospace'; x.lineWidth = 5; x.strokeStyle = '#000';
  x.fillStyle = s <= 10 ? (S.f % 20 < 10 ? '#ff5555' : '#fff') : '#fff';
  x.strokeText(`${mm}:${ss}`, W / 2, 40); x.fillText(`${mm}:${ss}`, W / 2, 40); x.lineWidth = 1;
  x.font = 'bold 26px monospace'; x.fillStyle = '#ffe066'; x.fillText(String(S.bz.puntos), W / 4, 44);
  x.font = '11px monospace'; x.fillStyle = '#ccd'; x.fillText(`PUNTOS · récord ${PROG.blitzMejor}`, W / 4, 62);
  x.font = 'bold 16px monospace'; x.fillStyle = '#ff9ee0'; x.fillText(`NIVEL ${S.bz.nivel}`, 3 * W / 4, 34);
  x.font = '12px monospace'; x.fillStyle = S.bz.combo >= 5 ? '#ff9ee0' : '#ccd';
  x.fillText(`combo ${S.bz.combo} · x${multCombo()}`, 3 * W / 4, 52);
  x.font = '10px monospace'; x.fillStyle = '#99a'; x.fillText('R: reiniciar al instante', 3 * W / 4, 68);
}

function pantallaFinBlitz(t) {
  const r = S.blitzRes, k = Math.min(1, (S.f - r.t0) / 50), visto = Math.round(r.pts * k);
  x.fillStyle = 'rgba(0,0,0,0.85)'; x.fillRect(120, 70, W - 240, 270);
  x.strokeStyle = r.record ? '#ffd400' : '#ff9ee0'; x.lineWidth = 3; x.strokeRect(120, 70, W - 240, 270); x.lineWidth = 1;
  x.textAlign = 'center'; x.font = 'bold 28px sans-serif'; x.fillStyle = '#ff9ee0'; x.fillText('ブリッツ · BLITZ', W / 2, 108);
  subtitulo('(burittsu = blitz, 2 minutos)', W / 2, 124, 10);
  x.font = 'bold 52px monospace'; x.fillStyle = '#ffe066'; x.fillText(String(visto), W / 2, 190);
  x.font = 'bold 16px monospace'; x.fillStyle = r.record ? '#ffd400' : '#ccd';
  x.fillText(r.record ? `¡NUEVO RÉCORD! (antes ${r.antes})` : `Récord: ${PROG.blitzMejor}`, W / 2, 220);
  x.font = '13px monospace'; x.fillStyle = '#ccd';
  x.fillText(`Nivel alcanzado ${r.nivel} · +${r.xp} XP${r.m ? ` · +${r.m} monedas` : ''}`, W / 2, 248);
  boton('Otra vez (R / Enter)', W / 2 - 90, 300, 190, () => tecla('enter'), '#ff9ee0', 32);
  boton('Volver', W / 2 + 100, 300, 120, () => tecla('escape'), '#ff4d8a', 32);
}
