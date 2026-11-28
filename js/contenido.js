// Contenido: poderes del mapa y capítulos del modo historia.
const POD = {
  gigante:  { k: '巨', n: '¡PALETA GIGANTE!', c: '#ffe600' },
  encoger:  { k: '小', n: '¡RIVAL ENCOGIDO!', c: '#ff66cc' },
  congelar: { k: '氷', n: '¡RIVAL CONGELADO!', c: '#88eeff' },
  turbo:    { k: '速', n: '¡BOLA DE FUEGO!', c: '#ff9900' },
  escudo:   { k: '盾', n: '¡ESCUDO!', c: '#44ff88' },
};

const CAPS = [
  { t: 'Cap. 1 · Kenji, el novato', pelo: '#2a2a2a', ojos: '#3a7bd5', ia: 3, mod: 'normal',
    intro: '¡Oye! Dicen que eres bueno con la paleta.\nYo soy Kenji y no pienso perder.', fin: '¡Imposible! ...Entrenaré el doble.\n¡Ya verás!' },
  { t: 'Cap. 2 · Rin, la relámpago', pelo: '#ff5fa2', ojos: '#cc0033', ia: 4, mod: 'rapido',
    intro: 'Mi pelota viaja más rápido que el rayo.\n¿Podrás siquiera verla?', fin: 'Me... me superaste.\nEres más rápido que el rayo.' },
  { t: 'Cap. 3 · Sensei Kaze', pelo: '#dddddd', ojos: '#22aa88', ia: 5, mod: 'viento',
    intro: 'El viento obedece a quien tiene calma.\nMuéstrame tu espíritu, joven.', fin: 'Tu espíritu arde.\nEl viento está de tu lado.' },
  { t: 'Cap. 4 · Kiri, la sombra', pelo: '#6a3fb5', ojos: '#999999', ia: 6, mod: 'niebla',
    intro: 'En la niebla nadie ve nada.\nSolo el corazón encuentra la pelota.', fin: 'Así que tu corazón ve\na través de la niebla...' },
  { t: 'Cap. 5 · Rey Pixel', pelo: '#ffc400', ojos: '#ff2200', ia: 7.5, mod: 'caos',
    intro: '¡JAJAJA! Soy el Rey Pixel, señor del caos.\n¡Tu alma de pong será mía!', fin: 'No... ¡mi reino de píxeles!\nEres el verdadero campeón.' },
];
const FIN_TXT = 'Los cinco rivales cayeron.\nTu alma de pong brilla más que nunca.';
const cap = () => CAPS[Math.min(S.cap, CAPS.length - 1)];
