// Sonido sintetizado con Web Audio (sin archivos). El navegador solo permite iniciarlo tras un gesto del usuario.
let audio = null, master = null;

function iniciarAudio() {
  if (audio || typeof AudioContext === 'undefined') return;
  try { audio = new AudioContext(); master = audio.createGain(); master.connect(audio.destination); volumen(); } catch (e) { audio = null; }
}
function volumen() { if (master) master.gain.value = (OPC.vol / 10) * 0.5; }

function tono(f, dur, tipo = 'square', f2 = null, vol = 0.3, retraso = 0) {
  if (!audio || OPC.vol === 0) return;
  const t0 = audio.currentTime + retraso, o = audio.createOscillator(), g = audio.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
}

function ruido(dur, vol = 0.4) {
  if (!audio || OPC.vol === 0) return;
  const n = Math.floor(audio.sampleRate * dur), buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = audio.createBufferSource(), g = audio.createGain(), fl = audio.createBiquadFilter();
  s.buffer = buf; g.gain.value = vol; fl.type = 'lowpass'; fl.frequency.value = 900;
  s.connect(fl); fl.connect(g); g.connect(master); s.start();
}

const SFX = {
  golpe: () => tono(520, 0.07, 'square', 380, 0.25),
  pared: () => tono(260, 0.05, 'square', null, 0.15),
  gol: () => [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.12, 'square', null, 0.2, i * 0.07)),
  poder: () => tono(300, 0.35, 'sawtooth', 1400, 0.2),
  escudo: () => tono(900, 0.25, 'triangle', 300, 0.3),
  explosion: () => { ruido(0.9, 0.6); tono(120, 0.6, 'sawtooth', 40, 0.3); },
  chispazo: () => ruido(0.2, 0.25),
  fanfarria: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tono(f, 0.16, 'triangle', null, 0.25, i * 0.11)),
  perder: () => [392, 330, 262].forEach((f, i) => tono(f, 0.2, 'triangle', null, 0.25, i * 0.15)),
  tic: () => tono(1200, 0.02, 'square', null, 0.12),
  menu: () => tono(660, 0.04, 'square', null, 0.12),
  cine: () => tono(200, 0.5, 'sine', 600, 0.2),
};
function sonido(n) { try { SFX[n](); } catch (e) {} }
