// Elementos RPG: cada jugador (J1 y J2 de este dispositivo) tiene un perfil con nivel, experiencia,
// puntos de habilidad y 5 estadísticas que mejoran su paleta. Desde el nivel 3 se desbloquea el Golpe de Ki.

const STATS = [
  { id: 'fue', n: 'Fuerza',   k: '力', d: 'La pelota sale más rápido de tu paleta (+1,5 % por nivel)' },
  { id: 'agi', n: 'Agilidad', k: '速', d: 'Tu paleta se mueve más rápido (+7 % por nivel)' },
  { id: 'tam', n: 'Defensa',  k: '守', d: 'Tu paleta es más alta (+6 % por nivel)' },
  { id: 'esp', n: 'Espíritu', k: '気', d: 'Tus poderes duran más y el Ki se carga más rápido' },
  { id: 'sue', n: 'Suerte',   k: '運', d: 'Ganas más monedas (+15 %) y más XP (+10 %) por nivel' },
];
const STAT_MAX = 5, NIVEL_MAX = 30, NIVEL_ESPECIAL = 3, PRECIO_PUNTO = 150;
const xpNecesaria = n => 100 + 50 * (n - 1);
const nuevoPerfil = () => ({ nivel: 1, xp: 0, puntos: 0, fue: 0, agi: 0, tam: 0, esp: 0, sue: 0 });

let perfiles = leerLS('pong_perfiles', null);
if (!Array.isArray(perfiles) || perfiles.length !== 2) perfiles = [nuevoPerfil(), nuevoPerfil()];
perfiles = perfiles.map(pf => Object.assign(nuevoPerfil(), pf));
const guardarPerfiles = () => guardarLS('pong_perfiles', perfiles);

// Rivales del modo historia: su nivel sube capítulo a capítulo.
const NIVEL_RIVAL = [1, 4, 8, 12, 16];
const BASE = { nivel: 1, fue: 0, agi: 0, tam: 0, esp: 0, sue: 0 };
const limpiarStats = s => {
  const o = { nivel: Math.max(1, Math.min(NIVEL_MAX, Number(s && s.nivel) || 1)) };
  STATS.forEach(st => { o[st.id] = Math.max(0, Math.min(STAT_MAX, Number(s && s[st.id]) || 0)); });
  return o;
};
const resumenPerfil = pf => limpiarStats(pf);

// Estadísticas que usa cada paleta (0..3) en la partida actual.
// Las mejoras del personaje SOLO cuentan en el modo historia. En los demás modos (clasificatoria, blitz,
// 2 jugadores, en red) todos juegan parejo: sin estadísticas y con el Golpe de Ki disponible.
const PAREJO = { ...BASE, nivel: NIVEL_ESPECIAL };
function statsDe(i) {
  if (S.modo !== 'historia') return PAREJO;
  if (i === 0) return resumenPerfil(perfiles[0]);
  const c = Math.min(S.cap, CAPS.length - 1);
  return { nivel: NIVEL_RIVAL[c], fue: c, agi: 0, tam: Math.floor(c / 2), esp: c, sue: 0 };
}
const especialDesbloqueado = i => statsDe(i).nivel >= NIVEL_ESPECIAL;

/* ---------- Experiencia ---------- */
// Da XP al perfil j (0 = J1, 1 = J2 de este dispositivo). x, y: dónde mostrar el "+XP" (opcional).
function darXP(j, n, px, py) {
  const pf = perfiles[j];
  if (!pf || pf.nivel >= NIVEL_MAX) return 0;
  n = Math.round(n * (1 + 0.1 * (S.modo === 'historia' ? pf.sue : 0)));   // Suerte: solo en la historia
  pf.xp += n;
  if (px !== undefined) fx({ tipo: 'flota', t: `+${n} XP`, x: px, y: py, c: '#9df', dur: 50 });
  while (pf.nivel < NIVEL_MAX && pf.xp >= xpNecesaria(pf.nivel)) {
    pf.xp -= xpNecesaria(pf.nivel); pf.nivel++; pf.puntos++;
    subirNivel(j, pf.nivel);
  }
  if (pf.nivel >= NIVEL_MAX) pf.xp = 0;
  guardarPerfiles();
  return n;
}
function subirNivel(j, nivel) {
  kanji('レベルアップ!', '#7dffb0');
  boom(W / 2, H / 2, null, 80, { v: 7, g: 0.05 });
  fx({ tipo: 'flota', t: `J${j + 1} → nivel ${nivel}${nivel === NIVEL_ESPECIAL ? ' · ¡Golpe de Ki!' : ''}`, x: W / 2, y: H / 2 + 40, c: '#7dffb0', dur: 120 });
  sonido('fanfarria');
}
// Jugador de este dispositivo al que le corresponde la XP de un equipo (null si es la IA o no aplica).
function jugadorDeEquipo(eq) {
  if (online()) return null;
  if (unJugador()) return eq === 0 ? 0 : null;
  return eq;
}

/* ---------- Golpe de Ki (必殺技) ---------- */
function cargarKi(i) {
  if (!especialDesbloqueado(i) || S.armado[i]) return;
  S.ki[i] = Math.min(100, S.ki[i] + 20 * (1 + 0.15 * statsDe(i).esp));
}
function intentarEspecial(i) {
  if (S.pant !== 'jugando' || !activo[i]) return;
  // Congelado: el poder sirve para romper el hielo.
  if (now() < ef.congelar[i]) {
    if (S.ki[i] >= 50) { S.ki[i] -= 50; ef.congelar[i] = 0; vis('deshielo', i, true); }
    else { ef.congelar[i] -= 350; vis('deshielo', i, now() >= ef.congelar[i]); }
    return;
  }
  if (!especialDesbloqueado(i) || S.ki[i] < 100 || S.armado[i]) return;
  S.armado[i] = true;
  vis('cargaKi', i);
}
// Pedido del jugador (tecla, mando o botón táctil). En red, el cliente se lo pide al anfitrión.
function pedirEspecial(i) {
  if (online() && !soyHost()) { if (i === R.slot) mandar({ t: 'esp' }); return; }
  intentarEspecial(i);
}
// Se llama desde rebote(): si la paleta tenía el golpe armado, la pelota sale disparada.
function golpeEspecial(i) {
  if (!S.armado[i]) return false;
  S.armado[i] = false; S.ki[i] = 0;
  if (i === 0) evento('ki');
  const sg = Math.sign(b.vx) || 1;
  b.vx = sg * Math.min(20, Math.abs(b.vx) * 1.6 + 2);
  vis('especial', i, b.y + BS / 2);
  return true;
}

/* ---------- Pantalla "Personaje" ---------- */
function filasPersonaje() {
  const pf = perfiles[S.pjJug];
  return [
    ...STATS.map(st => ({ tipo: 'stat', st, t: `${st.k} ${st.n}`, v: pf[st.id], d: st.d })),
    { tipo: 'comprar', t: `Entrenar: +1 punto (${PRECIO_PUNTO} monedas)`, d: `Tienes ${monedas[S.pjJug]} monedas. Las monedas se ganan jugando y en la ruleta.` },
    { tipo: 'reset', t: 'Reiniciar puntos', d: 'Recupera todos los puntos gastados para repartirlos de nuevo' },
    { tipo: 'volver', t: 'Volver', d: '' },
  ];
}
function abrirPersonaje() { S.pant = 'personaje'; S.pjSel = 0; S.pjJug = S.pjJug || 0; S.pjMsg = ''; }
function teclaPersonaje(k, ok) {
  const L = filasPersonaje(), pf = perfiles[S.pjJug], f = L[S.pjSel];
  if (k === 'escape') { alMenu(); return; }
  if (k === 'arrowup' || k === 'arrowdown') { S.pjSel = mover(S.pjSel, L.length, k); S.pjMsg = ''; sonido('menu'); return; }
  if (k === 'arrowleft' || k === 'arrowright') { S.pjJug = 1 - S.pjJug; S.pjMsg = ''; sonido('menu'); return; }
  if (!ok) return;
  if (f.tipo === 'stat') {
    if (pf.puntos <= 0) { S.pjMsg = 'No tienes puntos: sube de nivel o entrena con monedas'; sonido('perder'); return; }
    if (pf[f.st.id] >= STAT_MAX) { S.pjMsg = `${f.st.n} ya está al máximo`; return; }
    pf[f.st.id]++; pf.puntos--; S.pjMsg = `¡${f.st.n} sube a ${pf[f.st.id]}!`;
    boom(W / 2, 200, '#7dffb0', 25, { v: 5, g: 0 }); sonido('poder');
  }
  if (f.tipo === 'comprar') {
    if (monedas[S.pjJug] < PRECIO_PUNTO) { S.pjMsg = `Te faltan ${PRECIO_PUNTO - monedas[S.pjJug]} monedas`; sonido('perder'); return; }
    monedas[S.pjJug] -= PRECIO_PUNTO; pf.puntos++; guardar();
    S.pjMsg = '¡Entrenamiento completo! +1 punto'; sonido('golpe');
  }
  if (f.tipo === 'reset') {
    STATS.forEach(st => { pf.puntos += pf[st.id]; pf[st.id] = 0; });
    S.pjMsg = 'Puntos recuperados'; sonido('menu');
  }
  if (f.tipo === 'volver') { alMenu(); return; }
  guardarPerfiles();
}

function dibPersonaje(t) {
  const j = S.pjJug, pf = perfiles[j], sk = SKINS[S.sk[j]], L = filasPersonaje();
  x.textAlign = 'center'; x.font = 'bold 26px sans-serif'; x.fillStyle = '#7dffb0';
  x.fillText('修行 · MEJORAR PERSONAJE', W / 2, 32);
  subtitulo('(shugyō = entrenamiento) · las mejoras solo cuentan en el MODO HISTORIA', W / 2, 47, 10, '#7dffb0');

  // Ficha del jugador a la izquierda.
  x.font = 'bold 18px monospace'; x.fillStyle = sk.c; x.fillText(`◀ J${j + 1} ▶`, 120, 82);
  zona(50, 62, 140, 28, () => { S.pjJug = 1 - S.pjJug; S.pjMsg = ''; sonido('menu'); });
  x.save(); x.translate(100, 160); dibPala(S.sk[j], 90, t, false); x.restore();
  x.save(); x.translate(140, 160); x.rotate(t / 300); sk.bola(10, sk.c, t); x.restore();
  x.font = 'bold 22px monospace'; x.fillStyle = '#fff'; x.fillText(`Nivel ${pf.nivel}`, 120, 235);
  const need = xpNecesaria(pf.nivel), fr = pf.nivel >= NIVEL_MAX ? 1 : pf.xp / need;
  x.fillStyle = '#223'; x.fillRect(45, 245, 150, 10); x.fillStyle = '#9df'; x.fillRect(45, 245, 150 * fr, 10);
  x.font = '11px monospace'; x.fillStyle = '#aab'; x.fillText(pf.nivel >= NIVEL_MAX ? 'nivel máximo' : `${pf.xp} / ${need} XP`, 120, 270);
  x.font = 'bold 14px monospace'; x.fillStyle = pf.puntos ? '#ffd400' : '#889'; x.fillText(`Puntos: ${pf.puntos}`, 120, 292);
  x.font = '12px monospace'; x.fillStyle = '#ccc'; x.fillText(`${monedas[j]} monedas`, 120, 310);
  const des = pf.nivel >= NIVEL_ESPECIAL;
  x.font = 'bold 12px sans-serif'; x.fillStyle = des ? '#ffb347' : '#667';
  x.fillText('必殺技 Golpe de Ki', 120, 336);
  x.font = '10px monospace';
  x.fillText(des ? `tecla ${nombreTecla(TECLAS[j].especial)} con el Ki lleno` : `se desbloquea en nivel ${NIVEL_ESPECIAL}`, 120, 350);

  // Lista de mejoras a la derecha.
  L.forEach((f, i) => {
    const y = 82 + i * 30, sel = i === S.pjSel;
    if (sel) { x.fillStyle = `rgba(125,255,176,${0.18 + 0.08 * Math.sin(t / 150)})`; x.fillRect(240, y - 20, 530, 28); }
    x.textAlign = 'left'; x.font = sel ? 'bold 15px monospace' : '15px monospace'; x.fillStyle = sel ? '#fff' : '#bbc';
    x.fillText(f.t, 255, y);
    if (f.tipo === 'stat') {
      for (let k = 0; k < STAT_MAX; k++) { x.fillStyle = k < f.v ? '#7dffb0' : '#334'; x.fillRect(560 + k * 38, y - 13, 32, 12); }
    }
    zona(240, y - 20, 530, 28, () => { S.pjSel = i; teclaPersonaje('enter', true); }, () => { S.pjSel = i; });
  });
  x.textAlign = 'center'; x.font = '12px monospace'; x.fillStyle = '#ffb7c5';
  x.fillText(L[S.pjSel].d, 505, 82 + L.length * 30 + 4);
  x.font = 'bold 13px monospace'; x.fillStyle = '#ffe680'; x.fillText(S.pjMsg || '', 505, H - 30);
  x.font = '11px monospace'; x.fillStyle = '#99a';
  x.fillText('Haz clic o toca una fila para mejorar · ↑/↓ + Enter · ←/→ o toca J1/J2 para cambiar · Esc volver', W / 2, H - 10);
}
