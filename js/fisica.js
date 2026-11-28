// Física y reglas: paletas, pelota, poderes, goles, IA del modo historia.
// Altura de la paleta: poderes + estadística Defensa (+6 % por nivel).
const altura = i => PH * (now() < ef.gigante[i] ? 1.8 : 1) * (now() < ef.encoger[i] ? 0.55 : 1) * (1 + 0.06 * statsDe(i).tam);
const velPaleta = i => SPEED * (1 + 0.07 * statsDe(i).agi);   // Agilidad: +7 % por nivel

function servir(d) { b = { x: W / 2, y: H / 2, vx: velSaque() * d, vy: rnd(-3, 3) }; trail = []; S.ult = d > 0 ? 0 : 1; S.acelT = 0; }
// Deja la pelota quieta en el centro y saca tras 3 segundos (en Blitz, 0,75 s; el contador avanza en main.js).
function esperarSaque(d) {
  S.espera = S.modo === 'blitz' ? 45 : 180; S.sigDir = d;
  b = { x: W / 2 - BS / 2, y: H / 2 - BS / 2, vx: 0, vy: 0 }; trail = []; S.ult = d > 0 ? 0 : 1;
}
// Monedas para el jugador i de este dispositivo; la Suerte da +15 % por nivel.
function ganar(i, n) {
  if (online() || (S.modo === 'historia' && i === 1)) return 0;
  n = Math.round(n * (1 + 0.15 * (S.modo === 'historia' ? perfiles[i].sue : 0)));
  monedas[i] += n; guardar();
  return n;
}

function activar(i, tipo) {
  const t = now(), eq = i % 2, rivales = [0, 1, 2, 3].filter(j => j % 2 !== eq);
  const dur = 1 + 0.12 * statsDe(i).esp;   // Espíritu: los poderes duran más
  if (tipo === 'gigante') ef.gigante[i] = t + 5000 * dur;
  if (tipo === 'encoger') rivales.forEach(j => ef.encoger[j] = t + 5000 * dur);
  if (tipo === 'congelar') rivales.forEach(j => ef.congelar[j] = t + 1800 * dur);
  if (tipo === 'turbo') ef.turbo = t + 3000 * dur;
  if (tipo === 'escudo') ef.escudo[eq] = true;
  vis('poder', i, tipo, b.x + BS / 2, b.y + BS / 2);
  if (i === 0) evento('poderes');
  const j = jugadorDeEquipo(eq);
  if (j !== null && (S.modo !== 'historia' || i === 0)) darXP(j, 5, PX[i] + PW / 2, p[i] - 10);
}
function escudar(eq) {
  b.x = eq === 0 ? 10 : W - 10 - BS; b.vx = -b.vx; ef.escudo[eq] = false; S.ult = eq;
  vis('escudo', b.x + BS / 2, b.y + BS / 2);
}

function punto(eq, d) {
  S.s[eq]++; S.cine = false;
  const gx = d > 0 ? W - 20 : 20, gy = Math.max(30, Math.min(H - 30, b.y + BS / 2));
  vis('gol', eq, gx, gy);
  cerrarRally();
  ganar(eq, 5);
  const jx = jugadorDeEquipo(eq);
  if (jx !== null) darXP(jx, 10, gx < W / 2 ? 90 : W - 90, gy);
  if (eq === 0) evento('goles');
  if (S.modo === 'blitz') { blitzGol(eq); esperarSaque(d); return; }   // en Blitz se juega hasta que acabe el tiempo
  if (S.s[eq] >= metaPartida()) {
    // Punto decisivo: las paletas del equipo perdedor explotan.
    const L = 1 - eq;
    S.pant = 'kaboom'; S.kt = 0; S.ganador = eq; S.perdedor = L; S.destruido = L;
    vis('explota', L);
    return;
  }
  if (S.s[eq] === metaPartida() - 1 && S.s[1 - eq] < metaPartida() - 1) vis('kanji', '最終決戦!', '#ffff00');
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
    if (i === 0) {
      S.pant = 'capfin';
      const m = ganar(0, 40), xp = darXP(0, 80 + 40 * Math.min(S.cap, 4));
      setTexto(`${cap().fin}\n+${m} monedas · +${xp} XP`);
      evento('capitulo'); evento('gana');
    } else {
      S.pant = 'derrota';
      const xp = darXP(0, 20);
      setTexto(`¡Jajaja! Vuelve cuando seas más fuerte.\n+${xp} XP por el esfuerzo. Mejora a tu personaje.`);
      sonido('perder');
    }
  } else if (S.modo === 'clasif') {
    finClasif(i === 0);
  } else if (online()) {
    S.pant = 'fin_vs'; setTexto(''); xpFinRed(i);
  } else {
    S.pant = 'fin_vs';
    if (i === 0) evento('gana');
    const m = ganar(i, 50), xg = darXP(i, 60), xpp = darXP(1 - i, 25);
    setTexto(`J${i + 1}: +${m} monedas y +${xg} XP\nJ${2 - i}: +${xpp} XP`);
  }
}
// En red, cada dispositivo da la XP de fin de partida a su propio jugador (perfil J1).
function xpFinRed(eqGanador) {
  if (R.slot < 0) return;
  const gane = R.slot % 2 === eqGanador, n = darXP(0, gane ? 60 : 25);
  setTexto(`${gane ? '¡Ganaste!' : 'Perdiste, pero aprendiste.'} +${n} XP`);
}

function reiniciar() {
  S.s = [0, 0]; S.acc = 0; parts = []; trail = []; efectos = []; S.items = []; S.spawn = 0;
  S.cine = false; S.destruido = -1; S.zoom = 0; S.pausa = false; S.espera = 0;
  S.ki = [0, 0, 0, 0]; S.armado = [false, false, false, false]; S.fuegoHasta = 0; S.rally = 0;
  ef.gigante = [0, 0, 0, 0]; ef.encoger = [0, 0, 0, 0]; ef.congelar = [0, 0, 0, 0]; ef.turbo = 0; ef.escudo = [false, false];
  p.forEach((_, i) => p[i] = H / 2 - PH / 2);
}
function jugar() { S.pant = 'jugando'; reiniciar(); esperarSaque(Math.random() < 0.5 ? 1 : -1); }
function intro() { S.pant = 'intro'; setTexto(cap().intro); reiniciar(); servir(1); }

function ia() {
  const objetivo = b.vx > 0 ? b.y + BS / 2 - altura(1) / 2 : H / 2 - altura(1) / 2;
  const v = S.modo === 'clasif' ? S.rival.ia : S.modo === 'blitz' ? Math.min(9.5, 4 + S.bz.nivel * 0.6) : cap().ia;
  p[1] += Math.max(-v, Math.min(v, objetivo - p[1]));
  if (S.ki[1] >= 100 && b.vx > 0) intentarEspecial(1);   // los rivales también usan su Golpe de Ki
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
// Modos de un solo jugador humano (contra la IA): ese jugador usa W/S o las flechas, lo que prefiera.
const unJugador = () => S.modo === 'historia' || S.modo === 'clasif' || S.modo === 'blitz';
function entrada(i) {
  if (online() || (unJugador() && i === 0)) return controlPropio();
  return { up: keys[TECLAS[i].arriba] || virt[i].up, down: keys[TECLAS[i].abajo] || virt[i].down };
}

function paso() {
  const t = now();
  for (let i = 0; i < 4; i++) {
    if (!activo[i]) continue;
    if (t < ef.congelar[i]) {
      // La IA también intenta romper el hielo a golpes.
      if (unJugador() && i === 1 && Math.random() < 0.05) intentarEspecial(1);
      continue;
    }
    if (unJugador() && i === 1) { ia(); continue; }
    if (online() && i !== R.slot) { if (entradas[i].y !== undefined) p[i] = entradas[i].y; continue; }
    const e = entrada(i), v = velPaleta(i);
    if (e.up) p[i] -= v;
    if (e.down) p[i] += v;
  }
  p.forEach((y, i) => p[i] = Math.max(0, Math.min(H - altura(i), y)));
  if (S.espera > 0) return;   // durante la cuenta regresiva solo se mueven las paletas
  // Modos rápidos: aunque nadie la toque, la pelota acelera un 4 % cada 2 segundos.
  if (modoRapido() && ++S.acelT % 120 === 0) {
    const tope = topeVel({ fue: 0 });
    b.vx = Math.sign(b.vx) * Math.min(tope, Math.abs(b.vx) * 1.04);
  }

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
  // Cada golpe acelera la pelota; en los modos rápidos (Blitz, Clasificatoria) acelera más y llega más lejos.
  const st = statsDe(i), tope = topeVel(st), acel = (modoRapido() ? 1.07 : 1.05) + 0.015 * st.fue;
  b.x = bx;
  b.vx = Math.max(-tope, Math.min(tope, -b.vx * acel));
  S.acelT = 0;
  b.vy = Math.max(-9, Math.min(9, b.vy + (b.y + BS / 2 - p[i] - altura(i) / 2) / 12));
  S.ult = i;
  vis('rebote', i, b.y + BS / 2);
  contarRally();
  if (S.modo === 'blitz') blitzGolpe(i);
  if (!golpeEspecial(i)) cargarKi(i);
  const j = jugadorDeEquipo(i % 2);
  if (j !== null && (S.modo !== 'historia' || i === 0)) darXP(j, 2);
}
