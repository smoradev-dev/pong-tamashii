// Física y reglas: paletas, pelota, poderes, goles, IA del modo historia.
const altura = i => PH * (now() < ef.gigante[i] ? 1.8 : 1) * (now() < ef.encoger[i] ? 0.55 : 1);

function servir(d) { b = { x: W / 2, y: H / 2, vx: 6 * d, vy: rnd(-3, 3) }; trail = []; S.ult = d > 0 ? 0 : 1; }
// Deja la pelota quieta en el centro y saca tras 3 segundos (el contador avanza en main.js).
function esperarSaque(d) {
  S.espera = 180; S.sigDir = d;
  b = { x: W / 2 - BS / 2, y: H / 2 - BS / 2, vx: 0, vy: 0 }; trail = []; S.ult = d > 0 ? 0 : 1;
}
function ganar(i, n) {
  if (online() || (S.modo === 'historia' && i === 1)) return;
  monedas[i] += n; guardar();
}

function activar(i, tipo) {
  const t = now(), eq = i % 2, rivales = [0, 1, 2, 3].filter(j => j % 2 !== eq);
  if (tipo === 'gigante') ef.gigante[i] = t + 5000;
  if (tipo === 'encoger') rivales.forEach(j => ef.encoger[j] = t + 5000);
  if (tipo === 'congelar') rivales.forEach(j => ef.congelar[j] = t + 1800);
  if (tipo === 'turbo') ef.turbo = t + 3000;
  if (tipo === 'escudo') ef.escudo[eq] = true;
  vis('poder', i, tipo, b.x + BS / 2, b.y + BS / 2);
}
function escudar(eq) {
  b.x = eq === 0 ? 10 : W - 10 - BS; b.vx = -b.vx; ef.escudo[eq] = false; S.ult = eq;
  vis('escudo', b.x + BS / 2, b.y + BS / 2);
}

function punto(eq, d) {
  S.s[eq]++; S.cine = false;
  const gx = d > 0 ? W - 20 : 20, gy = Math.max(30, Math.min(H - 30, b.y + BS / 2));
  vis('gol', eq, gx, gy);
  ganar(eq, 5);
  if (S.s[eq] >= META) {
    // Punto decisivo: las paletas del equipo perdedor explotan.
    const L = 1 - eq;
    S.pant = 'kaboom'; S.kt = 0; S.ganador = eq; S.perdedor = L; S.destruido = L;
    vis('explota', L);
    return;
  }
  if (S.s[eq] === META - 1) vis('kanji', '最終決戦!', '#ffff00');
  esperarSaque(d);
}

function kaboom() {
  S.kt++;
  if (S.kt < 70 && S.kt % 7 === 0) vis('kb', S.perdedor);
  if (S.kt >= 150) final(S.ganador);
}

function final(i) {
  S.ganador = i;
  vis('fiesta');
  if (S.modo === 'historia') {
    if (i === 0) { S.pant = 'capfin'; setTexto(cap().fin); ganar(0, 40); }
    else { S.pant = 'derrota'; setTexto('¡Jajaja! Vuelve cuando seas más fuerte.'); sonido('perder'); }
  } else if (online()) { S.pant = 'fin_vs'; setTexto(''); }
  else { S.pant = 'fin_vs'; setTexto(`+50 monedas para el Jugador ${i + 1}`); ganar(i, 50); }
}

function reiniciar() {
  S.s = [0, 0]; S.acc = 0; parts = []; trail = []; efectos = []; S.items = []; S.spawn = 0;
  S.cine = false; S.destruido = -1; S.zoom = 0; S.pausa = false; S.espera = 0;
  ef.gigante = [0, 0, 0, 0]; ef.encoger = [0, 0, 0, 0]; ef.congelar = [0, 0, 0, 0]; ef.turbo = 0; ef.escudo = [false, false];
  p.forEach((_, i) => p[i] = H / 2 - PH / 2);
}
function jugar() { S.pant = 'jugando'; reiniciar(); esperarSaque(Math.random() < 0.5 ? 1 : -1); }
function intro() { S.pant = 'intro'; setTexto(cap().intro); reiniciar(); servir(1); }

function ia() {
  const objetivo = b.vx > 0 ? b.y + BS / 2 - altura(1) / 2 : H / 2 - altura(1) / 2;
  const v = cap().ia;
  p[1] += Math.max(-v, Math.min(v, objetivo - p[1]));
}

// La cámara cinemática solo se activa cuando la pelota ya cruzó la línea de la última paleta.
function peligro() {
  const eq = b.vx < 0 ? 0 : 1;
  if (ef.escudo[eq]) return false;
  const centro = b.x + BS / 2;
  return eq === 0 ? centro < M + PW / 2 : centro > W - M - PW / 2;
}

// Controles: teclado (teclas configurables) + mando + pantalla táctil.
function controlPropio() {
  return {
    up: keys[TECLAS[0].arriba] || keys[TECLAS[1].arriba] || virt[0].up || virt[1].up,
    down: keys[TECLAS[0].abajo] || keys[TECLAS[1].abajo] || virt[0].down || virt[1].down,
  };
}
function entrada(i) {
  if (online()) return controlPropio();
  return { up: keys[TECLAS[i].arriba] || virt[i].up, down: keys[TECLAS[i].abajo] || virt[i].down };
}

function paso() {
  const t = now();
  for (let i = 0; i < 4; i++) {
    if (!activo[i] || t < ef.congelar[i]) continue;
    if (S.modo === 'historia' && i === 1) { ia(); continue; }
    if (online() && i !== R.slot) { if (entradas[i].y !== undefined) p[i] = entradas[i].y; continue; }
    const e = entrada(i);
    if (e.up) p[i] -= SPEED;
    if (e.down) p[i] += SPEED;
  }
  p.forEach((y, i) => p[i] = Math.max(0, Math.min(H - altura(i), y)));
  if (S.espera > 0) return;   // durante la cuenta regresiva solo se mueven las paletas

  const mod = S.modo === 'historia' ? cap().mod : 'normal', turbo = t < ef.turbo;
  const mult = (turbo ? 1.6 : 1) * (mod === 'rapido' ? 1.3 : 1);
  if (mod === 'viento') b.vy += Math.sin(t / 700) * 0.12;
  if (mod === 'caos') b.vy += rnd(-0.25, 0.25);
  trail.push({ x: b.x + BS / 2, y: b.y + BS / 2 });
  if (trail.length > 14) trail.shift();
  const prevX = b.x;
  b.x += b.vx * mult; b.y += b.vy * mult; S.ang += 0.2 * mult;
  if (b.y <= 0 || b.y >= H - BS) { b.vy = -b.vy; b.y = Math.max(0, Math.min(H - BS, b.y)); vis('chispa', b.x, b.y); }
  b.vy = Math.max(-9, Math.min(9, b.vy));

  // Solo defiende el equipo hacia cuya portería va la pelota; primero la paleta de adelante.
  const enY = i => b.y + BS >= p[i] && b.y <= p[i] + altura(i);
  if (b.vx < 0) {
    for (const i of [2, 0]) if (activo[i] && b.x <= PX[i] + PW && prevX + BS >= PX[i] && enY(i)) { rebote(i, PX[i] + PW); break; }
  } else {
    for (const i of [3, 1]) if (activo[i] && b.x + BS >= PX[i] && prevX <= PX[i] + PW && enY(i)) { rebote(i, PX[i] - BS); break; }
  }

  if (b.vx < 0 && b.x <= 10 && ef.escudo[0]) escudar(0);
  if (b.vx > 0 && b.x + BS >= W - 10 && ef.escudo[1]) escudar(1);

  S.items = S.items.filter(it => {
    const dx = b.x + BS / 2 - it.x, dy = b.y + BS / 2 - it.y;
    if (dx * dx + dy * dy < 22 * 22) { activar(S.ult, it.tipo); return false; }
    return true;
  });
  if (++S.spawn >= 240 && S.items.length < 2) {
    S.spawn = 0;
    S.items.push({ x: rnd(W / 2 - 150, W / 2 + 150), y: rnd(60, H - 60), tipo: pick(Object.keys(POD)), f0: S.f });
  }

  if (b.x + BS < 0) return punto(1, -1);
  if (b.x > W) return punto(0, 1);
  const pel = peligro();
  if (S.cine && !pel) vis('kanji', 'まだだ!', '#ffffff');
  S.cine = pel;
}

function rebote(i, bx) {
  b.x = bx;
  b.vx = Math.max(-14, Math.min(14, -b.vx * 1.05));
  b.vy = Math.max(-9, Math.min(9, b.vy + (b.y + BS / 2 - p[i] - altura(i) / 2) / 12));
  S.ult = i;
  vis('rebote', i, b.y + BS / 2);
}
