// Controles: teclado, menús (principal, pausa, opciones), pantalla táctil, mandos y botones en pantalla.
// Todo pasa por tecla(k): los mandos y los botones simulan teclas.

const MENU = [
  { t: 'HISTORIA', d: 'tú vs. 5 rivales', k: 'h' },
  { t: '2 JUGADORES', d: 'mismo teclado o pantalla', k: 'v' },
  { t: 'EN RED', d: 'sala con código · hasta 4, 2 vs 2', k: 'l' },
  { t: 'RULETA', d: 'monedas ficticias', k: 'r' },
  { t: 'OPCIONES', d: 'sonido, efectos, teclas', k: 'o' },
];
const PAUSA = ['Continuar', 'Opciones', 'Salir al menú'];
const RESERVADAS = ['escape', 'enter', ' ', 'p'];
const nombreTecla = k => ({ arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', ' ': 'ESPACIO' })[k] || k.toUpperCase();

function listaOpciones() {
  return [
    { t: 'Volumen', v: '■'.repeat(OPC.vol) + '□'.repeat(10 - OPC.vol), tipo: 'vol' },
    { t: 'Efectos suaves (menos destellos)', v: OPC.suave ? 'SÍ' : 'NO', tipo: 'suave' },
    { t: 'J1 arriba', v: nombreTecla(TECLAS[0].arriba), tipo: 'tecla', id: [0, 'arriba'] },
    { t: 'J1 abajo', v: nombreTecla(TECLAS[0].abajo), tipo: 'tecla', id: [0, 'abajo'] },
    { t: 'J2 arriba', v: nombreTecla(TECLAS[1].arriba), tipo: 'tecla', id: [1, 'arriba'] },
    { t: 'J2 abajo', v: nombreTecla(TECLAS[1].abajo), tipo: 'tecla', id: [1, 'abajo'] },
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
  if (S.pant === 'opciones') return teclaOpciones(k, ok);
  if (S.pant === 'ruleta') return teclaRuleta(k, ok);
  if (S.pant === 'red') return teclaRed(k, ok);
  if (S.pant === 'sala') {
    if (k === 'escape') salirLan();
    if (k === 'c') cambiarSkinRed();
    if (ok && soyHost() && R.jug.filter(v => v !== null).length >= 2) iniciarLan();
    return;
  }
  if (k === 'escape' || k === 'p') {
    if (online()) { if (k === 'escape') salirLan(); return; }
    if (S.pant === 'jugando' || S.pant === 'kaboom') { pausar(); return; }
    if (k === 'escape') { S.pant = 'menu'; S.cine = false; }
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
    else if (S.pant === 'fin_vs') { if (!online()) S.pant = 'menu'; else if (soyHost()) S.pant = 'sala'; }
    else if (S.pant === 'fin_historia') S.pant = 'menu';
  }
}

function teclaMenu(k, ok) {
  if (k === 'arrowup' || k === 'arrowdown') { S.menuSel = mover(S.menuSel, MENU.length, k); sonido('menu'); return; }
  if (ok) k = MENU[S.menuSel].k;
  if (k === 'v') { S.modo = 'versus'; setActivo([true, true, false, false]); jugar(); }
  if (k === 'h') { S.modo = 'historia'; S.cap = 0; setActivo([true, true, false, false]); intro(); }
  if (k === 'l') abrirRed();
  if (k === 'r') abrirRuleta();
  if (k === 'o') abrirOpciones('menu');
  if (k === 'c') { S.sk[0] = (S.sk[0] + 1) % SKINS.length; sonido('menu'); }
  if (k === 'm') { S.sk[1] = (S.sk[1] + 1) % SKINS.length; sonido('menu'); }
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
  else { S.pausa = false; S.pant = 'menu'; S.cine = false; S.zoom = 0; }
}

/* ---------- Opciones ---------- */
function abrirOpciones(desde) { S.volverDe = desde; S.pant = 'opciones'; S.opSel = 0; }
function cerrarOpciones() {
  guardarOpciones();
  if (S.volverDe === 'pausa') { S.pant = S.pantPrevia; S.pausa = true; } else S.pant = 'menu';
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
  if (RESERVADAS.includes(k)) return;            // Esc cancela; Enter, Espacio y P están reservadas
  TECLAS[i][campo] = k; guardarOpciones(); sonido('golpe');
}

/* ---------- Teclado ---------- */
if (typeof addEventListener === 'function') {
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    const nueva = !keys[k];
    keys[k] = true;
    if (nueva || S.pant === 'opciones' || S.pant === 'menu') tecla(k);
  });
  addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
  addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
}

/* ---------- Pantalla táctil y ratón: arrastra en tu mitad del campo ---------- */
const toques = new Map();
function coordCanvas(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
if (cv.addEventListener) {
  cv.addEventListener('pointerdown', e => {
    iniciarAudio();
    if (S.pant !== 'jugando' || S.pausa) return;
    e.preventDefault();
    const c = coordCanvas(e);
    toques.set(e.pointerId, { lado: c.x < W / 2 ? 0 : 1, y: c.y });
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cv.addEventListener('pointermove', e => { const t = toques.get(e.pointerId); if (t) t.y = coordCanvas(e).y; });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, e => toques.delete(e.pointerId)));
}
// Altura objetivo del dedo para un lado (null = cualquier lado, en LAN).
function objetivoToque(lado) {
  let y = null;
  toques.forEach(t => { if (lado === null || t.lado === lado) y = t.y; });
  return y;
}

/* ---------- Mandos (Gamepad API) ---------- */
const padPrev = [[], [], [], []], dirPrev = [null, null, null, null];
function leerMandos() {
  const res = [null, null, null, null];
  const lista = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
  for (let g = 0; g < 4; g++) {
    const gp = lista && lista[g];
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
// A = aceptar, B = volver, Start = pausa, Y = cambiar skin; en la ruleta X/Y/RB eligen color.
function botonMando(g, nuevo, dir) {
  const P = S.pausa ? 'pausa' : S.pant;
  if (P === 'ruleta') {
    const c = TECLAS_RULETA[Math.min(g, 1)];
    if (dir === 'arrowup') tecla(c.mas); if (dir === 'arrowdown') tecla(c.menos);
    if (nuevo(2)) tecla(c.rojo); if (nuevo(3)) tecla(c.negro); if (nuevo(5)) tecla(c.oro);
    if (nuevo(0)) tecla(' '); if (nuevo(1)) tecla('escape');
    return;
  }
  if (P === 'jugando' || P === 'kaboom') { if (nuevo(9) || nuevo(1)) tecla('escape'); return; }
  if (dir && ['menu', 'opciones', 'pausa', 'red'].includes(P)) tecla(dir);
  if (nuevo(0) || nuevo(9)) tecla('enter');
  if (nuevo(1)) tecla('escape');
  if (nuevo(3)) tecla(P === 'menu' ? (g === 0 ? 'c' : 'm') : 'c');
}

// Une mandos y toques en las entradas virtuales de J1/J2 (en LAN ambas mueven tu paleta).
function actualizarControles() {
  const pads = leerMandos();
  for (let j = 0; j < 2; j++) {
    const pi = online() ? R.slot : j;
    let up = !!(pads[j] && pads[j].up), down = !!(pads[j] && pads[j].down);
    const ty = objetivoToque(online() ? (j === 0 ? null : -1) : j);
    if (ty !== null && pi >= 0) {
      const c = p[pi] + altura(pi) / 2;
      if (ty < c - 6) up = true; else if (ty > c + 6) down = true;
    }
    virt[j].up = up; virt[j].down = down;
  }
}

/* ---------- Botones en pantalla (táctil o ratón) ---------- */
const caja = document.getElementById('botones');
let firmaBotones = '';
function botonesPantalla() {
  const P = S.esperandoTecla ? 'espera' : S.pausa ? 'pausa' : S.pant;
  const t = k => () => tecla(k);
  if (P === 'menu') return [
    ...MENU.map(m => ({ t: m.t, f: t(m.k) })),
    { t: 'Skin J1', f: t('c') }, { t: 'Skin J2', f: t('m') },
  ];
  if (P === 'jugando' || P === 'kaboom') return online() ? [{ t: 'Salir', f: t('escape') }] : [{ t: 'Pausa', f: t('p') }];
  if (P === 'pausa') return PAUSA.map((n, i) => ({ t: n, f: () => { S.pausaSel = i; tecla('enter'); } }));
  if (P === 'opciones') return [
    { t: '▲', f: t('arrowup') }, { t: '▼', f: t('arrowdown') }, { t: '◀', f: t('arrowleft') }, { t: '▶', f: t('arrowright') },
    { t: 'Elegir', f: t('enter') }, { t: 'Volver', f: t('escape') },
  ];
  if (P === 'espera') return [{ t: 'Cancelar', f: t('escape') }];
  if (P === 'ruleta') return [
    ...[0, 1].flatMap(i => ['rojo', 'negro', 'oro'].map(c => ({ t: `J${i + 1} ${c}`, f: t(TECLAS_RULETA[i][c]) }))),
    { t: 'J1 +10', f: t('w') }, { t: 'J1 −10', f: t('s') }, { t: 'J2 +10', f: t('arrowup') }, { t: 'J2 −10', f: t('arrowdown') },
    { t: 'Girar', f: t(' ') }, { t: 'Salir', f: t('escape') },
  ];
  if (P === 'red') return [...opcionesRed().map(o => ({ t: o.t, f: o.f }))];
  if (P === 'sala') return [
    { t: 'Cambiar skin', f: t('c') },
    ...(HUB.on && HUB.codigo ? [{ t: 'Copiar enlace', f: copiarEnlace }] : []),
    { t: 'Empezar', f: t('enter') }, { t: 'Salir', f: t('escape') },
  ];
  return [{ t: 'Continuar', f: t('enter') }, { t: 'Menú', f: t('escape') }];
}
function copiarEnlace() {
  const url = enlaceSala();
  const listo = () => { R.msg = '¡Enlace copiado! Pásalo a tus amigos'; sonido('menu'); };
  if (typeof navigator !== 'undefined' && navigator.clipboard) navigator.clipboard.writeText(url).then(listo, () => { R.msg = url; });
  else R.msg = url;
}
function actualizarBotones() {
  if (!caja || !caja.appendChild) return;
  const P = S.esperandoTecla ? 'espera' : S.pausa ? 'pausa' : S.pant;
  const firma = P + '|' + online() + '|' + HUB.on + '|' + HUB.codigo + '|' + (P === 'red' ? opcionesRed().length : 0);
  if (firma === firmaBotones) return;
  firmaBotones = firma;
  caja.textContent = '';
  botonesPantalla().forEach(bt => {
    const el = document.createElement('button');
    el.textContent = bt.t; el.tabIndex = -1;
    el.addEventListener('pointerdown', e => { e.preventDefault(); bt.f(); });
    caja.appendChild(el);
  });
}
