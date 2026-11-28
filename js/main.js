// Bucle principal: la lógica avanza en pasos fijos de 1/60 s de tiempo real (igual en 60, 144 o 240 Hz)
// y la pantalla se dibuja una vez por cuadro.
const PASO_MS = 1000 / 60;
let reloj = 0, ultimoCuadro = null, cineAntes = false;

function tick() {
  S.f++;
  petalos.forEach(pt => {
    pt.x += pt.vx; pt.y += pt.vy; pt.r += pt.vr;
    if (pt.y > H + 10 || pt.x < -10) Object.assign(pt, nuevoPetalo(false));
  });
  actualizarControles();
  tickProgreso();
  if (!(online() && !soyHost())) tickBlitz();
  const t = now(), cliente = online() && !soyHost();
  if (!cliente && !S.pausa) {
    if (S.pant === 'jugando') {
      // Cuenta regresiva de 3 s antes de cada saque (en tiempo real, sin cámara lenta).
      if (S.espera > 0) {
        S.espera--;
        if (S.espera > 0 && S.espera % 60 === 0) sonido('tic');
        if (S.espera === 0) { servir(S.sigDir); sonido('golpe'); }
      }
      // Cámara lenta fuerte mientras la pelota está entrando; suave en el punto de partida.
      const puntoDePartido = S.modo !== 'blitz' && (S.s[0] === metaPartida() - 1 || S.s[1] === metaPartida() - 1);
      S.acc += S.cine ? 0.15 : puntoDePartido ? 0.6 : 1;
      while (S.acc >= 1 && S.pant === 'jugando') { S.acc -= 1; paso(); }
    } else if (S.pant === 'kaboom') kaboom();
    else if (S.pant === 'ruleta') girarRuleta();
  }
  if (cliente && S.pant === 'jugando') pasoCliente();
  if (S.pant === 'jugando' && !S.pausa && (t < ef.turbo || t < S.fuegoHasta)) boom(b.x + BS / 2, b.y + BS / 2, pick(['#fa0', '#f40', '#ff0']), 1, { v: 1, g: -0.05, L: 20, s: 5 });
  if (online()) red();
  if (S.tipeo < S.texto.length) S.tipeo += 0.6;
  if (S.cine && !cineAntes) sonido('cine');
  cineAntes = S.cine;

  let zt = 0;
  if (S.pant === 'jugando' && S.cine) { zt = 1; S.cx = b.x + BS / 2; S.cy = b.y + BS / 2; }
  else if (S.pant === 'kaboom' && S.kt < 90) { zt = 0.8; S.cx = PX[S.perdedor] + PW / 2; S.cy = p[S.perdedor] + PH / 2; }
  S.zoom += (zt - S.zoom) * (zt > S.zoom ? 0.2 : 0.1);

  if (!S.pausa) anima();
}

function loop() {
  const t = now();
  // Máximo 250 ms de recuperación (p. ej. al volver de otra pestaña) para no dar un salto enorme.
  reloj += ultimoCuadro === null ? PASO_MS : Math.min(250, t - ultimoCuadro);
  ultimoCuadro = t;
  while (reloj >= PASO_MS) { tick(); reloj -= PASO_MS; }
  draw(t);
  requestAnimationFrame(loop);
}
servir(1);
// Enlace compartido por el anfitrión (…/?sala=K7QX): entra directo a esa sala.
const salaEnlace = qp('sala');
if (salaEnlace && /^[A-Za-z0-9]{4}$/.test(salaEnlace)) unirseSala(salaEnlace.toUpperCase());
loop();
