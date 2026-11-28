// Controles: teclado, menús (principal, pausa, opciones), ratón y pantalla táctil sobre el lienzo, y mandos.
// Todo pasa por tecla(k): los mandos simulan teclas y las zonas clicables llaman a las mismas acciones.

// Menú principal en 3 secciones; cada una abre su submenú.
const MENU = [
  { t: 'HISTORIA', d: 'Un jugador: historia, clasificatoria, blitz, personaje y ruleta', k: 'h' },
  { t: 'MULTIJUGADOR', d: '2 jugadores en el mismo equipo, o en red hasta 4', k: 'm' },
  { t: 'OPCIONES', d: 'Sonido, efectos, teclas y skins', k: 'o' },
];
const SUBMENUS = {
  historia: { jp: '物語', es: 'HISTORIA', sub: '(monogatari = historia)', items: [
    { t: 'MODO HISTORIA', d: '5 capítulos contra rivales. Aquí cuentan las mejoras de tu personaje', f: () => { S.modo = 'historia'; S.cap = 0; setActivo([true, true, false, false]); intro(); } },
    { t: 'CLASIFICATORIA', d: 'Partidas rápidas a 3 puntos: sube tu rating y tu rango (D → X)', f: () => buscarRival() },
    { t: 'BLITZ', d: '2 minutos, la pelota cada vez más rápida: haz la mayor puntuación', f: () => iniciarBlitz() },
    { t: 'MEJORAR PERSONAJE', d: 'Sube de nivel y mejora tus estadísticas (solo para el modo historia)', f: () => abrirPersonaje() },
    { t: 'RULETA', d: 'Apuesta monedas ficticias para entrenar a tu personaje', f: () => abrirRuleta() },
    { t: 'VOLVER', d: '', f: () => volverMenuPrincipal() },
  ] },
  multi: { jp: '対戦', es: 'MULTIJUGADOR', sub: '(taisen = enfrentamiento)', items: [
    { t: '2 JUGADORES', d: 'Mismo teclado, pantalla táctil o dos mandos · todos parejos', f: () => { S.modo = 'versus'; setActivo([true, true, false, false]); jugar(); } },
    { t: 'EN RED', d: 'Sala con código · hasta 4 jugadores, 2 contra 2', f: () => abrirRed() },
    { t: 'VOLVER', d: '', f: () => volverMenuPrincipal() },
  ] },
  opciones: { jp: '設定', es: 'OPCIONES', sub: '(settei = configuración)', items: [
    { t: 'AJUSTES', d: 'Volumen, efectos suaves y teclas', f: () => abrirOpciones('menu') },
    { t: 'SKINS', d: 'Elige la apariencia de J1 y J2', f: () => abrirSkins() },
    { t: 'VOLVER', d: '', f: () => volverMenuPrincipal() },
  ] },
};
const SECCION = { h: 'historia', m: 'multi', o: 'opciones' };
function abrirSub(id) { S.sub = id; S.subSel = 0; S.pant = 'submenu'; sonido('menu'); }
function volverMenuPrincipal() { S.sub = null; alMenu(); }
// Al salir de un modo o pantalla se vuelve a la sección de la que vino (o al menú principal).
function alMenu() { S.pant = S.sub ? 'submenu' : 'menu'; S.cine = false; S.pausa = false; }
function teclaSub(k, ok) {
  const L = SUBMENUS[S.sub].items;
  if (k === 'escape') return volverMenuPrincipal();
  if (k === 'arrowup' || k === 'arrowdown') { S.subSel = mover(S.subSel, L.length, k); sonido('menu'); return; }
  if (ok) L[S.subSel].f();
}
const PAUSA = ['Continuar', 'Opciones', 'Salir al menú'];
const RESERVADAS = ['escape', 'enter', ' ', 'p'];
const nombreTecla = k => ({ arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', ' ': 'ESPACIO' })[k] || k.toUpperCase();

function listaOpciones() {
  return [
    { t: 'Volumen', v: '■'.repeat(OPC.vol) + '□'.repeat(10 - OPC.vol), tipo: 'vol' },
    { t: 'Efectos suaves (menos destellos)', v: OPC.suave ? 'SÍ' : 'NO', tipo: 'suave' },
    { t: 'J1 arriba', v: nombreTecla(TECLAS[0].arriba), tipo: 'tecla', id: [0, 'arriba'] },
    { t: 'J1 abajo', v: nombreTecla(TECLAS[0].abajo), tipo: 'tecla', id: [0, 'abajo'] },
    { t: 'J1 golpe de Ki', v: nombreTecla(TECLAS[0].especial), tipo: 'tecla', id: [0, 'especial'] },
    { t: 'J2 arriba', v: nombreTecla(TECLAS[1].arriba), tipo: 'tecla', id: [1, 'arriba'] },
    { t: 'J2 abajo', v: nombreTecla(TECLAS[1].abajo), tipo: 'tecla', id: [1, 'abajo'] },
    { t: 'J2 golpe de Ki', v: nombreTecla(TECLAS[1].especial), tipo: 'tecla', id: [1, 'especial'] },
    { t: 'Restablecer teclas', v: '', tipo: 'reset' },
    { t: 'Volver', v: '', tipo: 'volver' },
  ];
}

const mover = (sel, n, k) => (sel + (k === 'arrowup' ? -1 : 1) + n) % n;

function tecla(k) {
  iniciarAudio();
  const ok = k === ' ' || k === 'enter';
  if (S.esperandoTecla) return asignarTecla(k);
  if (S.pausa) return teclaPausa(k, ok);
  if (S.pant === 'menu') return teclaMenu(k, ok);
  if (S.pant === 'submenu') return teclaSub(k, ok);
  if (S.pant === 'fin_blitz') { if (k === 'escape') alMenu(); else if (ok || k === 'r') iniciarBlitz(); return; }
  if (S.pant === 'jugando' && S.modo === 'blitz' && k === 'r') { iniciarBlitz(); return; }   // reinicio instantáneo
  if (S.pant === 'opciones') return teclaOpciones(k, ok);
  if (S.pant === 'ruleta') return teclaRuleta(k, ok);
  if (S.pant === 'red') return teclaRed(k, ok);
  if (S.pant === 'personaje') return teclaPersonaje(k, ok);
  if (S.pant === 'skins') return teclaSkins(k, ok);
  // Clasificatoria: buscar rival → VS → partida → resultado (Enter = otra partida al instante).
  if (S.pant === 'buscando') { if (k === 'escape') alMenu(); return; }
  if (S.pant === 'vs') { if (k === 'escape') alMenu(); else if (ok) jugar(); return; }
  if (S.pant === 'fin_clasif') { if (k === 'escape') alMenu(); else if (ok || k === 'r') buscarRival(); return; }
  if (S.pant === 'sala') {
    if (k === 'escape') salirLan();
    if (k === 'c') cambiarSkinRed();
    if (ok && soyHost() && R.jug.filter(v => v !== null).length >= 2) iniciarLan();
    return;
  }
  // Golpe de Ki durante la partida.
  if (S.pant === 'jugando') {
    const esp = k === TECLAS[0].especial || k === TECLAS[1].especial;
    if (online()) { if (esp) pedirEspecial(R.slot); }
    else if (unJugador()) { if (esp) pedirEspecial(0); }
    else {
      if (k === TECLAS[0].especial) pedirEspecial(0);
      if (k === TECLAS[1].especial) pedirEspecial(1);
    }
  }
  if (k === 'escape' || k === 'p') {
    if (online()) { if (k === 'escape') salirLan(); return; }
    if (S.pant === 'jugando' || S.pant === 'kaboom') { pausar(); return; }
    if (k === 'escape') { alMenu(); S.cine = false; }
    return;
  }
  if (ok && S.pant !== 'jugando' && S.pant !== 'kaboom') {
    if (S.tipeo < S.texto.length) S.tipeo = S.texto.length;
    else if (S.pant === 'intro') jugar();
    else if (S.pant === 'capfin') {
      S.cap++;
      if (S.cap < CAPS.length) intro();
      else { S.pant = 'fin_historia'; setTexto(FIN_TXT); }
    }
    else if (S.pant === 'derrota') intro();
    else if (S.pant === 'fin_vs') { if (!online()) jugar(); else if (soyHost()) S.pant = 'sala'; }   // revancha inmediata
    else if (S.pant === 'fin_historia') alMenu();
  }
}

function teclaMenu(k, ok) {
  if (k === 'arrowup' || k === 'arrowdown') { S.menuSel = mover(S.menuSel, MENU.length, k); sonido('menu'); return; }
  if (ok) k = MENU[S.menuSel].k;
  if (SECCION[k]) abrirSub(SECCION[k]);
}

/* ---------- Pausa (solo partidas locales) ---------- */
function pausar() { S.pausa = true; S.pausaSel = 0; S.pausaT0 = now(); sonido('menu'); }
function reanudar() {
  // Los poderes duran en tiempo real: se corren para que la pausa no los consuma.
  const dt = now() - S.pausaT0;
  ['gigante', 'encoger', 'congelar'].forEach(k => ef[k] = ef[k].map(v => v ? v + dt : 0));
  if (ef.turbo) ef.turbo += dt;
  S.pausa = false;
}
function teclaPausa(k, ok) {
  if (k === 'escape' || k === 'p') return reanudar();
  if (k === 'arrowup' || k === 'arrowdown') { S.pausaSel = mover(S.pausaSel, PAUSA.length, k); sonido('menu'); return; }
  if (!ok) return;
  if (S.pausaSel === 0) reanudar();
  else if (S.pausaSel === 1) { S.pantPrevia = S.pant; S.pausa = false; abrirOpciones('pausa'); }
  else { S.pausa = false; alMenu(); S.cine = false; S.zoom = 0; }
}

/* ---------- Opciones ---------- */
function abrirOpciones(desde) { S.volverDe = desde; S.pant = 'opciones'; S.opSel = 0; }
function cerrarOpciones() {
  guardarOpciones();
  if (S.volverDe === 'pausa') { S.pant = S.pantPrevia; S.pausa = true; } else alMenu();
}
function teclaOpciones(k, ok) {
  const L = listaOpciones(), it = L[S.opSel];
  if (k === 'escape') return cerrarOpciones();
  if (k === 'arrowup' || k === 'arrowdown') { S.opSel = mover(S.opSel, L.length, k); sonido('menu'); return; }
  const lr = k === 'arrowleft' ? -1 : k === 'arrowright' ? 1 : 0;
  if (it.tipo === 'vol' && (lr || ok)) { OPC.vol = lr ? Math.max(0, Math.min(10, OPC.vol + lr)) : (OPC.vol + 1) % 11; volumen(); sonido('golpe'); }
  if (it.tipo === 'suave' && (lr || ok)) { OPC.suave = !OPC.suave; sonido('menu'); }
  if (it.tipo === 'tecla' && ok) S.esperandoTecla = it.id;
  if (it.tipo === 'reset' && ok) { TECLAS.forEach((T, i) => Object.assign(T, TECLAS_DEF[i])); sonido('golpe'); }
  if (it.tipo === 'volver' && ok) return cerrarOpciones();
  guardarOpciones();
}
function asignarTecla(k) {
  const [i, campo] = S.esperandoTecla;
  S.esperandoTecla = null;
  // Esc cancela; Enter y P están reservadas. Espacio solo se permite para el Golpe de Ki.
  if (RESERVADAS.includes(k) && !(k === ' ' && campo === 'especial')) return;
  TECLAS[i][campo] = k; guardarOpciones(); sonido('golpe');
}

/* ---------- Teclado ---------- */
if (typeof addEventListener === 'function') {
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    const nueva = !keys[k];
    keys[k] = true;
    if (nueva || ['opciones', 'menu', 'submenu', 'personaje', 'skins', 'red'].includes(S.pant)) tecla(k);
  });
  addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
  addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
}

/* ---------- Ratón y pantalla táctil sobre el lienzo ---------- */
// Primero se revisan las zonas clicables (menús, botones). Si no hay ninguna y se está jugando,
// arrastrar en tu mitad del campo mueve tu paleta.
const toques = new Map();
function coordCanvas(e) {
  // Se descuenta el borde del lienzo para que el clic caiga exactamente donde se ve.
  const r = cv.getBoundingClientRect(), bl = cv.clientLeft || 0, bt = cv.clientTop || 0;
  const cw = cv.clientWidth || r.width, ch = cv.clientHeight || r.height;
  return { x: (e.clientX - r.left - bl) * W / cw, y: (e.clientY - r.top - bt) * H / ch };
}
if (cv.addEventListener) {
  cv.addEventListener('pointerdown', e => {
    iniciarAudio();
    if (e.pointerType === 'touch') S.tactil = true;
    const c = coordCanvas(e);
    raton.x = c.x; raton.y = c.y;
    const z = zonaEn(c.x, c.y);
    if (z) { e.preventDefault(); z.alClic(); return; }
    if (S.pant !== 'jugando' || S.pausa) return;
    e.preventDefault();
    toques.set(e.pointerId, { lado: c.x < W / 2 ? 0 : 1, y: c.y });
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cv.addEventListener('pointermove', e => {
    const c = coordCanvas(e);
    const t = toques.get(e.pointerId);
    if (t) { t.y = c.y; return; }
    if (e.pointerType === 'mouse') {
      raton.x = c.x; raton.y = c.y;
      const z = zonaEn(c.x, c.y);
      if (z && z.alPasar) z.alPasar();
    }
  });
  cv.addEventListener('pointerleave', () => { raton.x = raton.y = -1; });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, e => {
    toques.delete(e.pointerId);
    if (e.pointerType === 'touch') raton.x = raton.y = -1;
  }));
}
// Altura objetivo del dedo para un lado (null = cualquier lado, en red).
function objetivoToque(lado) {
  let y = null;
  toques.forEach(t => { if (lado === null || t.lado === lado) y = t.y; });
  return y;
}

/* ---------- Mandos (Gamepad API) ---------- */
const padPrev = [[], [], [], []], dirPrev = [null, null, null, null];
function leerMandos() {
  const res = [null, null, null, null];
  const lista2 = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
  for (let g = 0; g < 4; g++) {
    const gp = lista2 && lista2[g];
    if (!gp) continue;
    const bt = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    const up = ay < -0.5 || bt(12), down = ay > 0.5 || bt(13), left = ax < -0.5 || bt(14), right = ax > 0.5 || bt(15);
    res[g] = { up, down };
    const dir = up ? 'arrowup' : down ? 'arrowdown' : left ? 'arrowleft' : right ? 'arrowright' : null;
    const pulsado = gp.buttons.map(x2 => x2.pressed);
    botonMando(g, i => pulsado[i] && !padPrev[g][i], dir !== dirPrev[g] ? dir : null);
    padPrev[g] = pulsado; dirPrev[g] = dir;
  }
  return res;
}
// A = aceptar, B = volver, X = golpe de Ki, Start = pausa; en la ruleta X/Y/RB eligen color.
function botonMando(g, nuevo, dir) {
  const P = S.pausa ? 'pausa' : S.pant;
  if (P === 'ruleta') {
    if (dir === 'arrowup') tecla('w'); if (dir === 'arrowdown') tecla('s');
    if (nuevo(2)) tecla('q'); if (nuevo(3)) tecla('e'); if (nuevo(5)) tecla('r');
    if (nuevo(0)) tecla(' '); if (nuevo(1)) tecla('escape');
    return;
  }
  if (P === 'jugando' || P === 'kaboom') {
    if (nuevo(2)) pedirEspecial(online() ? R.slot : unJugador() ? 0 : Math.min(g, 1));
    if (nuevo(9) || nuevo(1)) tecla('escape');
    return;
  }
  if (P === 'skins' && dir) { S.skFila = Math.min(g, 1); }
  if (dir && ['menu', 'submenu', 'opciones', 'pausa', 'red', 'personaje', 'skins'].includes(P)) tecla(dir);
  if (P === 'fin_clasif' || P === 'vs' || P === 'buscando' || P === 'fin_blitz') { if (nuevo(0) || nuevo(9)) tecla('enter'); if (nuevo(1)) tecla('escape'); return; }
  if (nuevo(0) || nuevo(9)) tecla('enter');
  if (nuevo(1)) tecla('escape');
  if (nuevo(3) && P === 'sala') tecla('c');
}

// Une mandos y toques en las entradas virtuales de J1/J2 (en red ambas mueven tu paleta).
function actualizarControles() {
  const pads = leerMandos();
  for (let j = 0; j < 2; j++) {
    const pi = online() ? R.slot : unJugador() ? 0 : j;
    let up = !!(pads[j] && pads[j].up), down = !!(pads[j] && pads[j].down);
    // En red o contra la IA, tocar en cualquier lado mueve tu paleta.
    const ty = objetivoToque(online() || unJugador() ? (j === 0 ? null : -1) : j);
    if (ty !== null && pi >= 0) {
      const c = p[pi] + altura(pi) / 2;
      if (ty < c - 6) up = true; else if (ty > c + 6) down = true;
    }
    virt[j].up = up; virt[j].down = down;
  }
}

function copiarEnlace() {
  const url = enlaceSala();
  const listo = () => { R.msg = '¡Enlace copiado! Pásalo a tus amigos'; sonido('menu'); };
  if (typeof navigator !== 'undefined' && navigator.clipboard) navigator.clipboard.writeText(url).then(listo, () => { R.msg = url; });
  else R.msg = url;
}
