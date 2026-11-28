// Efectos visuales y sonoros. En LAN el anfitrión los reenvía para que todos los vean (ver vis()).
function boom(px, py, c, n, o = {}) {
  const v = o.v || 4;
  n = Math.min(n, 900 - parts.length);
  for (let i = 0; i < n; i++) parts.push({
    x: px, y: py, vx: rnd(-v, v), vy: rnd(-v, v), life: o.L || 30, L: o.L || 30,
    c: c || `hsl(${rnd(0, 360)},100%,60%)`, g: o.g ?? 0.1, s: o.s || 4, forma: o.forma || 'rect', rot: rnd(0, 6), vr: rnd(-0.3, 0.3)
  });
}
const fx = o => efectos.push({ age: 0, ...o });
// Traducción al español que se muestra en pequeño debajo de cada texto en japonés.
const TRAD = {
  '消滅!': '¡desintegrado!', '爆発!!': '¡explosión!', '最終決戦!': '¡batalla final!', 'まだだ!': '¡todavía no!',
  '盾!': '¡escudo!', '運命!': '¡destino!', '大当たり!!': '¡premio gordo!', '勝利!': '¡victoria!', '残念...': 'qué lástima...',
  '決まる!?': '¿entra?', '魂': 'alma', '運': 'suerte',
  '巨': 'gigante', '小': 'encoger', '氷': 'congelar', '速': 'turbo',
  '一時停止': 'pausa', '設定': 'opciones', '対戦ロビー': 'sala de combate', 'ルーレット': 'ruleta',
  '解凍!': '¡descongelado!', '昇格!': '¡ascenso de rango!', '降格...': 'bajaste de rango...', '達成!': '¡reto cumplido!', '新記録!': '¡nuevo récord!',
  'レベルアップ!': '¡subiste de nivel!', '必殺!': '¡golpe especial!', '気合!': '¡ki cargado!',
};
const kanji = (t, c) => { efectos = efectos.filter(e => e.tipo !== 'kanji'); fx({ tipo: 'kanji', t, c, dur: 60 }); };

// Efecto de gol según la skin del equipo que anota.
function efectoGol(i, gx, gy) {
  const sk = SKINS[S.sk[i]], c = sk.c;
  shake = 16; S.impacto = 3; sonido('gol');
  fx({ tipo: 'anillo', x: gx, y: gy, c, dur: 40, r: 160 });
  if (sk.gol === 'derezz') { boom(gx, gy, c, 60, { v: 7, g: 0, s: 5 }); fx({ tipo: 'lineas', c, dur: 30 }); kanji('消滅!', c); }
  if (sk.gol === 'serpiente') { fx({ tipo: 'serpiente', x: gx, y: gy, dir: gx < W / 2 ? 1 : -1, dur: 90 }); kanji('¡ÑAM!', c); }
  if (sk.gol === 'tetris') { fx({ tipo: 'tetris', y: Math.max(52, Math.min(H - 52, gy)), dur: 45 }); boom(gx, gy, null, 50, { v: 6, g: 0.25, s: 7 }); kanji('¡TETRIS!', '#ff44ff'); }
  if (sk.gol === 'waka') { fx({ tipo: 'pacman', y: gy, dir: gx < W / 2 ? 1 : -1, dur: 80 }); kanji('WAKA WAKA', c); }
  if (sk.gol === 'ladrillos') { boom(gx, gy, null, 40, { v: 6, g: 0.3, forma: 'ladrillo', L: 60 }); kanji('¡CRASH!', c); }
  if (sk.gol === 'invasion') { boom(gx, gy, c, 70, { v: 5, g: 0, s: 6 }); fx({ tipo: 'anillo', x: gx, y: gy, c: '#fff', dur: 60, r: 260 }); kanji('¡INVASIÓN!', c); }
}

const VIS = {
  chispa: (bx, by) => { boom(bx, by, '#fff', 4); sonido('pared'); },
  rebote: (i, by) => { S.sq[i] = 1; shake = Math.max(shake, 3); boom(i % 2 === 0 ? PX[i] + PW : PX[i], by, SKINS[S.sk[i]].c, 10); sonido('golpe'); },
  poder: (i, tipo, bx, by) => {
    const P = POD[tipo];
    S.flash = 0.35; S.impacto = 2; sonido('poder');
    fx({ tipo: 'corte', t: P.n, k: P.k, c: SKINS[S.sk[i]].c, dir: i % 2 === 0 ? 1 : -1, dur: 70 });
    fx({ tipo: 'anillo', x: bx, y: by, c: P.c, dur: 30, r: 90 });
    boom(bx, by, P.c, 30, { v: 5, g: 0 });
  },
  escudo: (bx, by) => { shake = 8; sonido('escudo'); fx({ tipo: 'anillo', x: bx, y: by, c: '#44ff88', dur: 35, r: 120 }); kanji('盾!', '#44ff88'); },
  gol: (i, gx, gy) => efectoGol(i, gx, gy),
  explota: L => {
    equipo(L).forEach(j => {
      const px = PX[j] + PW / 2, py = p[j] + altura(j) / 2;
      boom(px, py, null, 150, { v: 9, g: 0.08, s: 6, L: 70 });
      boom(px, py, SKINS[S.sk[j]].c, 40, { v: 7, g: 0.3, forma: 'ladrillo', L: 90 });
      [0, 8, 16].forEach(dl => fx({ tipo: 'anillo', x: px, y: py, c: '#fff', dur: 50, r: 260, age: -dl }));
    });
    kanji('爆発!!', '#ff4400'); S.flash = 1; S.impacto = 6; shake = 30; sonido('explosion');
  },
  kb: L => {
    const js = equipo(L);
    if (!js.length) return;
    const j = pick(js), px = PX[j] + PW / 2, py = p[j] + PH / 2;
    boom(px + rnd(-30, 30), py + rnd(-50, 50), null, 25, { v: 6, g: 0.05, s: 6 });
    fx({ tipo: 'anillo', x: px, y: py, c: pick(['#fff', '#ff0', '#f80']), dur: 30, r: 140 });
    shake = Math.max(shake, 10); sonido('chispazo');
  },
  // Romper el hielo: cada golpe suelta trozos; al liberarse, explosión de hielo.
  deshielo: (i, libre) => {
    const px = PX[i] + PW / 2, py = p[i] + altura(i) / 2;
    boom(px, py, '#bff4ff', libre ? 40 : 8, { v: libre ? 6 : 3, g: 0.15, s: 4 });
    if (libre) { kanji('解凍!', '#8ef'); fx({ tipo: 'anillo', x: px, y: py, c: '#8ef', dur: 30, r: 80 }); sonido('escudo'); }
    else { S.sq[i] = 0.5; sonido('pared'); }
  },
  // Golpe de Ki: aviso al armarlo y explosión de energía al golpear la pelota.
  cargaKi: i => {
    S.armado[i] = true;
    kanji('気合!', '#ffb347'); sonido('cine');
    fx({ tipo: 'anillo', x: PX[i] + PW / 2, y: p[i] + PH / 2, c: '#ffb347', dur: 30, r: 70 });
  },
  especial: (i, by) => {
    S.armado[i] = false; S.ki[i] = 0; S.fuegoHasta = now() + 1500;
    const c = SKINS[S.sk[i]].c, bx = i % 2 === 0 ? PX[i] + PW : PX[i];
    kanji('必殺!', '#ff7a00');
    fx({ tipo: 'corte', t: '¡GOLPE DE KI!', k: '気', c, dir: i % 2 === 0 ? 1 : -1, dur: 55 });
    fx({ tipo: 'anillo', x: bx, y: by, c: '#ffb347', dur: 40, r: 200 });
    boom(bx, by, '#ffb347', 50, { v: 8, g: 0 }); boom(bx, by, c, 30, { v: 6, g: 0 });
    shake = 18; S.flash = 0.5; S.impacto = 3; sonido('explosion');
  },
  kanji: (t, c) => kanji(t, c),
  fiesta: () => { boom(W / 2, H / 2, null, 120, { v: 8 }); sonido('fanfarria'); },
};
function vis(n, ...a) { VIS[n](...a); if (soyHost()) R.cola.push([n, a]); }

function anima() {
  parts = parts.filter(q => q.life-- > 0);
  parts.forEach(q => { q.x += q.vx; q.y += q.vy; q.vy += q.g; q.rot += q.vr; });
  efectos.forEach(e => e.age++);
  efectos = efectos.filter(e => e.age < e.dur);
  if (shake > 0) shake--;
  if (S.impacto > 0) S.impacto--;
  S.flash *= 0.9; S.sq = S.sq.map(v => v * 0.85);
}
