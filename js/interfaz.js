// Interfaz: menús y pantallas dibujados en el lienzo. Todo se elige con ratón, dedo, teclado o mando:
// cada pantalla registra "zonas" clicables mientras se dibuja (se rehacen en cada cuadro).
let zonas = [];
const raton = { x: -1, y: -1 };
function zona(x0, y0, w, h, alClic, alPasar) { zonas.push({ x0, y0, w, h, alClic, alPasar }); }
function zonaEn(px, py) {
  for (let i = zonas.length - 1; i >= 0; i--) {
    const z = zonas[i];
    if (px >= z.x0 && px <= z.x0 + z.w && py >= z.y0 && py <= z.y0 + z.h) return z;
  }
  return null;
}
const sobre = (x0, y0, w, h) => raton.x >= x0 && raton.x <= x0 + w && raton.y >= y0 && raton.y <= y0 + h;
function rrect(x0, y0, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(x0, y0, w, h, r); else x.rect(x0, y0, w, h); }

// Botón dibujado en el lienzo.
function boton(txt, cx, cy, w, fn, color = '#ff4d8a', h = 30, activo2 = true) {
  const x0 = cx - w / 2, y0 = cy - h / 2, hov = activo2 && sobre(x0, y0, w, h);
  rrect(x0, y0, w, h, 7);
  x.fillStyle = !activo2 ? 'rgba(40,40,50,.7)' : hov ? color : 'rgba(42,24,48,.92)'; x.fill();
  x.strokeStyle = activo2 ? color : '#555'; x.lineWidth = 1.5; x.stroke(); x.lineWidth = 1;
  x.textAlign = 'center'; x.font = 'bold 13px monospace'; x.fillStyle = activo2 ? '#fff' : '#777';
  x.fillText(txt, cx, cy + 4);
  if (activo2) zona(x0, y0, w, h, fn);
}

// Lista vertical con selección (teclado/mando) y zonas (ratón/dedo).
function lista(n, y0, paso, x0, ancho, alto, sel, alElegir, alPasar, dibFila, color = '255,77,138') {
  for (let i = 0; i < n; i++) {
    const y = y0 + i * paso, top = y - alto * 0.68, esSel = i === sel;
    if (esSel) { x.fillStyle = `rgba(${color},${0.25 + 0.1 * Math.sin(now() / 150)})`; rrect(x0, top, ancho, alto, 6); x.fill(); }
    dibFila(i, y, esSel);
    zona(x0, top, ancho, alto, () => alElegir(i), () => alPasar(i));
  }
}

function titulo(jp, es, sub, y = 38, color = '#ffb7c5') {
  x.textAlign = 'center'; x.font = 'bold 28px sans-serif'; x.fillStyle = color;
  x.fillText(`${jp} · ${es}`, W / 2, y);
  subtitulo(sub, W / 2, y + 16, 10, color);
}

/* ---------- Menú principal ---------- */
function pantallaMenu(t) {
  x.textAlign = 'center';
  ['P', 'O', 'N', 'G', ' ', '魂'].forEach((ch, k) => {
    x.font = k === 5 ? 'bold 70px sans-serif' : 'bold 64px monospace';
    x.fillStyle = `hsl(${(t / 10 + k * 50) % 360},100%,62%)`; x.lineWidth = 6; x.strokeStyle = '#000';
    const px = W / 2 + (k - 2.5) * 62, py = 72 + Math.sin(t / 200 + k) * 7;
    x.strokeText(ch, px, py); x.fillText(ch, px, py);
  });
  x.lineWidth = 1;
  subtitulo('(alma)', W / 2 + 2.5 * 62, 90, 11, '#ffb7c5');
  x.font = 'bold 12px monospace'; x.fillStyle = '#ffb7c5'; x.fillText('～ TAMASHII EDITION ～', W / 2, 98);
  panelClasifMenu();
  panelRetosMenu();
  lista(MENU.length, 162, 52, W / 2 - 160, 320, 42, S.menuSel,
    i => { S.menuSel = i; tecla(MENU[i].k); },
    i => { if (S.menuSel !== i) { S.menuSel = i; sonido('menu'); } },
    (i, y, sel) => {
      x.textAlign = 'center'; x.font = sel ? 'bold 24px monospace' : '22px monospace'; x.fillStyle = sel ? '#fff' : '#bbc';
      x.fillText((sel ? '▶ ' : '') + MENU[i].t, W / 2, y);
    });
  x.textAlign = 'center'; x.font = '12px monospace'; x.fillStyle = '#ffb7c5'; x.fillText(MENU[S.menuSel].d, W / 2, 336);
  x.font = '11px monospace'; x.fillStyle = '#99a';
  x.fillText('Elige con el ratón, tocando la pantalla, ↑/↓ + Enter o con el mando', W / 2, 356);
  x.fillStyle = '#ccd';
  x.fillText(perfiles.map((pf, i) => `J${i + 1}: nivel ${pf.nivel} · ${monedas[i]} monedas`).join('      '), W / 2, 380);
  x.textAlign = 'right'; x.font = '10px monospace'; x.fillStyle = '#667'; x.fillText(`v${VERSION}`, W - 8, H - 6);
}

/* ---------- Submenús: Historia, Multijugador, Opciones ---------- */
function pantallaSub(t) {
  const M = SUBMENUS[S.sub], L = M.items;
  titulo(M.jp, M.es, M.sub, 46);
  const paso = L.length > 4 ? 38 : 48;
  lista(L.length, 112, paso, W / 2 - 200, 400, paso - 6, S.subSel,
    i => { S.subSel = i; L[i].f(); },
    i => { if (S.subSel !== i) { S.subSel = i; sonido('menu'); } },
    (i, y, sel) => {
      x.textAlign = 'center'; x.font = sel ? 'bold 20px monospace' : '19px monospace';
      x.fillStyle = L[i].t === 'VOLVER' ? (sel ? '#fff' : '#889') : sel ? '#fff' : '#bbc';
      x.fillText((sel ? '▶ ' : '') + L[i].t, W / 2, y);
    });
  x.textAlign = 'center'; x.font = '12px monospace'; x.fillStyle = '#ffb7c5'; x.fillText(L[S.subSel].d, W / 2, 112 + L.length * paso);
  // Resumen útil según la sección.
  x.font = '11px monospace'; x.fillStyle = '#ccd';
  if (S.sub === 'historia') {
    const pf = perfiles[0], r = rangoDe(PROG.tr);
    x.fillText(`Nivel ${pf.nivel} · ${pf.puntos} puntos sin usar · ${monedas[0]} monedas · ${r.l} ${PROG.tr} TR · Blitz récord ${PROG.blitzMejor}`, W / 2, H - 14);
  } else if (S.sub === 'multi') x.fillText('En multijugador todos juegan parejos: las mejoras del personaje no cuentan', W / 2, H - 14);
  else x.fillText(`J1: ${SKINS[S.sk[0]].n} · J2: ${SKINS[S.sk[1]].n}`, W / 2, H - 14);
  x.textAlign = 'right'; x.font = '10px monospace'; x.fillStyle = '#667'; x.fillText(`v${VERSION}`, W - 8, H - 6);
}

/* ---------- Skins ---------- */
function abrirSkins() { S.pant = 'skins'; S.skFila = 0; }
function teclaSkins(k, ok) {
  const f = S.skFila;
  if (k === 'escape' || ok) { alMenu(); return; }
  if (k === 'arrowup' || k === 'arrowdown') { S.skFila = 1 - f; sonido('menu'); return; }
  if (k === 'arrowleft' || k === 'arrowright') { S.sk[f] = (S.sk[f] + (k === 'arrowleft' ? -1 : 1) + SKINS.length) % SKINS.length; sonido('menu'); }
}
function pantallaSkins(t) {
  titulo('着せ替え', 'SKINS', '(kisekae = cambiar de ropa)', 34);
  for (let f = 0; f < 2; f++) {
    const yc = 148 + f * 152, filaSel = f === S.skFila;
    x.textAlign = 'left'; x.font = 'bold 14px monospace'; x.fillStyle = filaSel ? '#fff' : '#99a';
    x.fillText(`${filaSel ? '▶ ' : ''}Jugador ${f + 1}`, 46, yc - 65);
    SKINS.forEach((sk, k) => {
      const cx = 100 + k * 120, x0 = cx - 55, y0 = yc - 58, elegida = S.sk[f] === k, hov = sobre(x0, y0, 110, 112);
      rrect(x0, y0, 110, 112, 8);
      x.fillStyle = elegida ? 'rgba(255,255,255,.12)' : hov ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.35)'; x.fill();
      x.strokeStyle = elegida ? sk.c : '#444'; x.lineWidth = elegida ? 3 : 1; x.stroke(); x.lineWidth = 1;
      x.save(); x.translate(cx - 16, yc - 2); dibPala(k, 64, t, false); x.restore();
      x.save(); x.translate(cx + 20, yc - 2); x.rotate(t / 300); sk.bola(9, sk.c, t); x.restore();
      x.textAlign = 'center'; x.font = 'bold 13px monospace'; x.fillStyle = sk.c; x.fillText(sk.n, cx, yc + 44);
      if (elegida) { x.font = 'bold 14px sans-serif'; x.fillStyle = '#fff'; x.fillText('✓', cx + 42, y0 + 18); }
      zona(x0, y0, 110, 112, () => { S.sk[f] = k; S.skFila = f; sonido('menu'); }, () => { S.skFila = f; });
    });
  }
  const sk = SKINS[S.sk[S.skFila]];
  x.textAlign = 'center'; x.font = '12px monospace'; x.fillStyle = '#ffb7c5';
  x.fillText(`J${S.skFila + 1} · ${sk.n} · ${sk.g}`, W / 2, 375);
  x.font = '10px monospace'; x.fillStyle = '#889';
  x.fillText('Homenajes a Tron, Snake, Tetris, Pac-Man, Arkanoid y Space Invaders (solo colores y formas)', W / 2, 393);
  boton('Volver', 60, 30, 90, () => { alMenu(); });
}

/* ---------- Opciones ---------- */
function pantallaOpciones(t) {
  titulo('設定', 'OPCIONES', '(settei = configuración)', 32);
  const L = listaOpciones();
  lista(L.length, 72, 27, 120, W - 240, 25, S.opSel,
    i => { S.opSel = i; tecla('enter'); },
    i => { if (S.opSel !== i) S.opSel = i; },
    (i, y, sel) => {
      const o = L[i];
      x.font = sel ? 'bold 15px monospace' : '15px monospace';
      x.textAlign = 'left'; x.fillStyle = sel ? '#fff' : '#bbc'; x.fillText(o.t, 135, y);
      x.textAlign = 'right'; x.fillStyle = o.tipo === 'vol' ? '#ffd400' : '#8ef'; x.fillText(o.v, W - 135, y);
    });
  x.textAlign = 'center'; x.font = '11px monospace'; x.fillStyle = '#99a';
  x.fillText('Haz clic o toca una opción para cambiarla · ↑/↓ + Enter · ←/→ volumen · Esc volver', W / 2, H - 10);
  if (S.esperandoTecla) {
    x.fillStyle = 'rgba(0,0,0,.88)'; x.fillRect(0, 0, W, H);
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = 'bold 22px monospace'; x.fillText('Pulsa la nueva tecla...', W / 2, H / 2);
    x.font = '13px monospace'; x.fillStyle = '#aab';
    x.fillText('Haz clic o pulsa Esc para cancelar (Enter y P están reservadas; Espacio solo para el Golpe de Ki)', W / 2, H / 2 + 28);
    zona(0, 0, W, H, () => { S.esperandoTecla = null; });
  }
}

/* ---------- Pausa ---------- */
function pantallaPausa(t) {
  x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(0, 0, W, H);
  x.textAlign = 'center'; x.font = 'bold 40px sans-serif'; x.fillStyle = '#fff'; x.fillText('一時停止 · PAUSA', W / 2, 115);
  subtitulo('(ichiji teishi = pausa)', W / 2, 138, 12, '#ffb7c5');
  lista(PAUSA.length, 195, 42, W / 2 - 150, 300, 36, S.pausaSel,
    i => { S.pausaSel = i; tecla('enter'); },
    i => { S.pausaSel = i; },
    (i, y, sel) => { x.textAlign = 'center'; x.font = sel ? 'bold 20px monospace' : '19px monospace'; x.fillStyle = sel ? '#fff' : '#bbc'; x.fillText((sel ? '▶ ' : '') + PAUSA[i], W / 2, y); });
  x.font = '12px monospace'; x.fillStyle = '#99a'; x.fillText('Esc o P para continuar', W / 2, H - 20);
}

/* ---------- Jugar en red ---------- */
function pantallaRed(t) {
  titulo('オンライン', 'JUGAR EN RED', '(onrain = en línea)', 40);
  const L = opcionesRed();
  lista(L.length, 112, 50, W / 2 - 230, 460, 44, S.redSel || 0,
    i => { S.redSel = i; L[i].f(); },
    i => { S.redSel = i; },
    (i, y, sel) => {
      x.textAlign = 'center'; x.font = sel ? 'bold 18px monospace' : '17px monospace'; x.fillStyle = sel ? '#fff' : '#bbc';
      x.fillText((sel ? '▶ ' : '') + L[i].t, W / 2, y);
      if (L[i].d) { x.font = '11px monospace'; x.fillStyle = '#ffb7c5'; x.fillText(L[i].d, W / 2, y + 14); }
    });
  x.textAlign = 'center'; x.font = '12px monospace'; x.fillStyle = '#99a';
  x.fillText('La conexión es directa entre navegadores; si tu red la bloquea,', W / 2, H - 52);
  x.fillText('se usa el servidor de respaldo automáticamente (si está configurado).', W / 2, H - 36);
  x.font = 'bold 13px monospace'; x.fillStyle = '#ffe680'; x.fillText(R.msg, W / 2, H - 12);
}

/* ---------- Sala ---------- */
function pantallaSala(t) {
  x.textAlign = 'center'; x.font = 'bold 28px sans-serif'; x.fillStyle = `hsl(${S.f * 3 % 360},100%,65%)`;
  x.fillText('対戦ロビー · SALA', W / 2, 34);
  subtitulo('(taisen robī = sala de combate)', W / 2, 50, 10, '#ffb7c5');
  if (HUB.codigo) { x.font = 'bold 16px monospace'; x.fillStyle = '#fff'; x.fillText(`CÓDIGO DE SALA: ${HUB.codigo}`, W / 2, 72); }
  else if (typeof location !== 'undefined' && location.host) { x.font = '12px monospace'; x.fillStyle = '#ccd'; x.fillText(`Conectado a ${location.host}`, W / 2, 70); }
  for (let k = 0; k < 4; k++) {
    const cx = 100 + k * 200, oc = R.jug[k] !== null && R.jug[k] !== undefined;
    x.strokeStyle = oc ? SKINS[S.sk[k]].c : '#555'; x.setLineDash(oc ? [] : [6, 6]); x.lineWidth = 2;
    x.strokeRect(cx - 80, 82, 160, 190); x.setLineDash([]); x.lineWidth = 1;
    x.textAlign = 'center'; x.fillStyle = '#aab'; x.font = '12px monospace';
    x.fillText(`J${k + 1} · ${k % 2 === 0 ? 'IZQ' : 'DER'} · ${k < 2 ? 'atrás' : 'adelante'}`, cx, 100);
    if (oc) {
      x.save(); x.translate(cx - 20, 175); dibPala(S.sk[k], 90, t, false); x.restore();
      x.save(); x.translate(cx + 22, 175); x.rotate(t / 300); SKINS[S.sk[k]].bola(10, SKINS[S.sk[k]].c, t); x.restore();
      x.fillStyle = SKINS[S.sk[k]].c; x.font = 'bold 14px monospace'; x.fillText(SKINS[S.sk[k]].n, cx, 242);
      const st = statsDe(k);
      x.fillStyle = '#fff'; x.font = '12px monospace';
      x.fillText(`${R.slot === k ? 'TÚ · ' : ''}${R.host === k ? '★ anfitrión' : ''}`, cx, 260);
      if (R.via && R.via[k] && R.host !== k) { x.font = '10px monospace'; x.fillStyle = R.via[k] === 'directa' ? '#6f6' : '#fd4'; x.fillText(`conexión ${R.via[k]}`, cx, 116); }
    } else { x.fillStyle = '#666'; x.font = '13px monospace'; x.fillText('esperando...', cx, 180); }
  }
  const tunel = !HUB.codigo && typeof location !== 'undefined' && /trycloudflare\.com/.test(location.hostname);
  const aviso = R.msg || (soyHost() && HUB.codigo ? 'Comparte el código o el enlace: los demás eligen "Unirse con código"' : '')
    || (soyHost() && tunel ? 'Consejo: el anfitrión juega con menos lag abriendo http://localhost:8081' : '')
    || (!soyHost() && R.slot >= 0 ? 'El anfitrión inicia la partida' : '');
  x.textAlign = 'center'; x.font = 'bold 13px monospace'; x.fillStyle = '#ffe680'; x.fillText(aviso, W / 2, 296);
  const n = R.jug.filter(v => v !== null).length, puede = soyHost() && n >= 2;
  const bts = [['Cambiar skin', cambiarSkinRed, R.slot >= 0]];
  if (HUB.on && HUB.codigo) bts.push(['Copiar enlace', copiarEnlace, true]);
  if (soyHost()) bts.push([n >= 2 ? '¡Empezar!' : 'Faltan jugadores', () => tecla('enter'), puede]);
  bts.push(['Salir', salirLan, true]);
  bts.forEach(([txt, fn, ok], i) => boton(txt, W / 2 + (i - (bts.length - 1) / 2) * 160, 330, 145, fn, '#ff4d8a', 32, ok));
  x.font = '11px monospace'; x.fillStyle = '#99a';
  x.fillText('Para jugar: W/S o ↑/↓, mando o arrastra el dedo · Golpe de Ki: Espacio o ←, botón X o el botón 気', W / 2, 375);
}

/* ---------- Paneles de historia y fin de partida ---------- */
function panel(tit, color, pie, puedeSeguir = true) {
  x.fillStyle = 'rgba(0,0,0,0.82)'; x.fillRect(60, 90, W - 120, 220);
  x.strokeStyle = color; x.lineWidth = 3; x.strokeRect(60, 90, W - 120, 220); x.lineWidth = 1;
  x.textAlign = 'center'; x.fillStyle = color; x.font = `bold ${26 + Math.sin(now() / 150) * 2}px monospace`;
  x.fillText(tit, W / 2, 135);
  x.fillStyle = '#eee'; x.font = '16px monospace'; x.textAlign = 'left';
  S.texto.slice(0, Math.floor(S.tipeo)).split('\n').forEach((l, k) => x.fillText(l, 90, 180 + k * 28));
  x.textAlign = 'center'; x.fillStyle = '#aab'; x.font = '13px monospace';
  x.fillText(pie, W / 2 - 40, 292);
  if (S.modo === 'historia' && ['intro', 'capfin', 'derrota'].includes(S.pant)) cara(W - 150, 205, cap().pelo, cap().ojos);
  if (puedeSeguir) zona(60, 90, W - 120, 220, () => tecla('enter'));
  if (!online()) boton('Menú', W - 120, 288, 80, () => tecla('escape'));
}

/* ---------- Botones durante la partida ---------- */
function botonesJuego(t) {
  if (S.pant !== 'jugando' || S.pausa) return;
  if (!online()) {
    const hov = sobre(W - 44, 6, 36, 30);
    rrect(W - 44, 6, 36, 30, 6); x.fillStyle = hov ? 'rgba(255,77,138,.8)' : 'rgba(0,0,0,.45)'; x.fill();
    x.fillStyle = '#fff'; x.fillRect(W - 32, 13, 4, 16); x.fillRect(W - 23, 13, 4, 16);
    zona(W - 44, 6, 36, 30, () => tecla('p'));
  }
  // Botón de Golpe de Ki en pantallas táctiles.
  if (!S.tactil) return;
  const mios = online() ? [R.slot] : (unJugador() ? [0] : [0, 1]);
  mios.forEach(i => {
    const helado = now() < ef.congelar[i];
    if (i < 0 || !activo[i] || !(especialDesbloqueado(i) || helado)) return;
    const cx = i % 2 === 0 ? 46 : W - 46, cy = H - 46, lleno = S.ki[i] >= 100;
    x.globalAlpha = lleno || helado ? 0.95 : 0.45;
    x.beginPath(); x.arc(cx, cy, 30, 0, Math.PI * 2); x.fillStyle = helado ? '#3aa8d8' : S.armado[i] ? '#ff7a00' : 'rgba(0,0,0,.55)'; x.fill();
    x.strokeStyle = '#ffb347'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * S.ki[i] / 100); x.stroke(); x.lineWidth = 1;
    x.fillStyle = '#fff'; x.font = 'bold 24px sans-serif'; x.textAlign = 'center'; x.fillText('気', cx, cy + 8);
    x.globalAlpha = 1;
    zona(cx - 32, cy - 32, 64, 64, () => pedirEspecial(i));
  });
}

/* ---------- Dibujo de cada cuadro ---------- */
function draw(t) {
  zonas = [];
  x.save();
  const sh = OPC.suave ? shake * 0.3 : shake;
  if (sh) x.translate(rnd(-sh, sh) / 2, rnd(-sh, sh) / 2);
  fondo(t);
  const P = S.pant;
  if (P === 'menu') pantallaMenu(t);
  else if (P === 'ruleta') dibRuleta(t);
  else if (P === 'sala') pantallaSala(t);
  else if (P === 'red') pantallaRed(t);
  else if (P === 'opciones') pantallaOpciones(t);
  else if (P === 'personaje') dibPersonaje(t);
  else if (P === 'skins') pantallaSkins(t);
  else if (P === 'buscando') pantallaBuscando(t);
  else if (P === 'vs') pantallaVs(t);
  else if (P === 'submenu') pantallaSub(t);
  else {
    x.save(); camara(); mundo(t); x.restore();
    hud(t);
    cine(S.zoom);
    if (P === 'intro') panel(cap().t, '#00e5ff', `Rival de nivel ${NIVEL_RIVAL[Math.min(S.cap, 4)]} · toca o pulsa Espacio para empezar`);
    if (P === 'capfin') panel('¡Capítulo superado!', '#ffd400', 'Toca o pulsa Espacio para continuar');
    if (P === 'derrota') panel('DERROTA', '#ff5555', 'Toca o pulsa Espacio para reintentar el capítulo');
    if (P === 'fin_vs') {
      if (online()) panel(`¡Gana el equipo ${S.ganador === 0 ? 'IZQUIERDO' : 'DERECHO'}!`, SKINS[S.sk[S.ganador]].c, soyHost() ? 'Toca o pulsa Espacio para volver a la sala' : 'Esperando al anfitrión...', soyHost());
      else panel(`¡Gana el Jugador ${S.ganador + 1}!`, SKINS[S.sk[S.ganador]].c, 'Toca o pulsa Enter para la revancha');
    }
    if (P === 'fin_clasif') pantallaFinClasif(t);
    if (P === 'fin_blitz') pantallaFinBlitz(t);
    if (P === 'fin_historia') panel('¡HISTORIA COMPLETADA!', '#ffd400', 'Toca o pulsa Espacio para volver al menú');
    if (S.pausa) pantallaPausa(t);
  }
  dibEfectos(true);
  if (P !== 'menu' && capaJuegoEncima()) { x.save(); camara(); dibJuego(t); x.restore(); }
  botonesJuego(t);
  const fl = OPC.suave ? S.flash * 0.2 : S.flash;
  if (fl > 0.01) { x.fillStyle = `rgba(255,255,255,${fl})`; x.fillRect(-30, -30, W + 60, H + 60); }
  if (S.impacto > 0 && !OPC.suave) { x.globalCompositeOperation = 'difference'; x.fillStyle = '#fff'; x.fillRect(-30, -30, W + 60, H + 60); x.globalCompositeOperation = 'source-over'; }
  x.restore();
  if (cv.style) cv.style.cursor = zonaEn(raton.x, raton.y) ? 'pointer' : 'default';
}
