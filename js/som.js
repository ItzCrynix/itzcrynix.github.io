// Efeitos sintetizados na hora; só os do Space Invaders são arquivos, os originais do jogo. O eco de caverna é o toque de Noita.
export let mudo = false;
let audio, saida;

function liga() {
  audio = new AudioContext();
  saida = new GainNode(audio, {gain: 0.6});
  const tamanho = audio.sampleRate * 1.3;
  const eco = new AudioBuffer({length: tamanho, sampleRate: audio.sampleRate, numberOfChannels: 2});
  for (const canal of [0, 1]) {
    const onda = eco.getChannelData(canal);
    for (let i = 0; i < tamanho; i++) onda[i] = (Math.random() * 2 - 1) * (1 - i / tamanho) ** 3;
  }
  saida.connect(audio.destination);
  saida.connect(new ConvolverNode(audio, {buffer: eco})).connect(new GainNode(audio, {gain: 0.35})).connect(audio.destination);
}

// O navegador só libera som depois do primeiro clique ou tecla.
function pronto() {
  if (mudo || navigator.userActivation?.hasBeenActive === false) return false;
  if (!audio) liga();
  return true;
}

function solta(fonte, {t, vol, espera = 0}) {
  const inicio = audio.currentTime + espera, volume = new GainNode(audio, {gain: 0});
  volume.gain.setValueAtTime(vol, inicio);
  volume.gain.exponentialRampToValueAtTime(0.001, inicio + t);
  fonte.connect(volume).connect(saida);
  fonte.start(inicio);
  fonte.stop(inicio + t);
}

function nota(de, {ate = de, tipo = 'square', t = 0.1, vol = 0.3, espera = 0} = {}) {
  if (!pronto()) return;
  const onda = new OscillatorNode(audio, {type: tipo, frequency: de}), inicio = audio.currentTime + espera;
  onda.frequency.setValueAtTime(de, inicio);
  onda.frequency.exponentialRampToValueAtTime(ate, inicio + t);
  solta(onda, {t, vol, espera});
}

function ruido(frequencia, {t = 0.1, vol = 0.3, espera = 0} = {}) {
  if (!pronto()) return;
  const buffer = new AudioBuffer({length: audio.sampleRate * t, sampleRate: audio.sampleRate}), onda = buffer.getChannelData(0);
  for (let i = 0; i < onda.length; i++) onda[i] = Math.random() * 2 - 1;
  const fonte = new AudioBufferSourceNode(audio, {buffer}), filtro = new BiquadFilterNode(audio, {type: 'bandpass', frequency: frequencia});
  fonte.connect(filtro);
  // solta() liga a saída do filtro, mas quem começa e para é a fonte
  solta({connect: n => filtro.connect(n), start: i => fonte.start(i), stop: i => fonte.stop(i)}, {t, vol, espera});
}

const escala = (notas, passo, opcoes) => notas.forEach((n, i) => nota(n, {...opcoes, espera: i * passo}));
const varia = (min, max) => min + Math.random() * (max - min);

const VOLUME_ARQUIVO = 0.3;

export const som = {
  arquivo: nome => {
    if (!pronto()) return;
    const faixa = new Audio(`audio/${nome}.mp3`);
    faixa.volume = VOLUME_ARQUIVO;
    faixa.play().catch(() => {}); // sem o efeito, o jogo segue
  },
  passa: () => nota(900, {tipo: 'sine', t: 0.03, vol: 0.08}),
  clica: () => nota(420, {ate: 260, tipo: 'triangle', t: 0.05, vol: 0.2}),
  abre: () => escala([392, 587], 0.05, {tipo: 'sine', t: 0.12, vol: 0.18}),
  fecha: () => escala([587, 392], 0.05, {tipo: 'sine', t: 0.1, vol: 0.16}),
  tema: () => nota(330, {ate: 392, tipo: 'sine', t: 0.16, vol: 0.14}),
  gota: () => nota(varia(480, 620), {ate: 1250, tipo: 'sine', t: 0.07, vol: 0.22}),
  ouro: () => nota(varia(1500, 2300), {tipo: 'triangle', t: 0.09, vol: 0.2}),
  // caveira
  fala: () => nota(varia(260, 420), {t: 0.05, vol: 0.16}),
  pula: () => nota(170, {ate: 760, t: 0.18, vol: 0.25}),
  alegra: () => escala([660, 990], 0.07, {t: 0.08, vol: 0.14}),
  assusta: () => nota(300, {ate: 1100, t: 0.14, vol: 0.25}),
  irrita: () => { nota(120, {ate: 45, tipo: 'sawtooth', t: 0.7, vol: 0.5}); ruido(220, {t: 0.6, vol: 0.8}); },
  // jogos
  anda: () => ruido(1500, {t: 0.03, vol: 0.4}),
  bate: () => nota(110, {ate: 70, t: 0.06, vol: 0.25}),
  puxa: () => { ruido(500, {t: 0.14, vol: 0.6}); nota(95, {ate: 60, t: 0.18}); },
  planta: () => nota(330, {ate: 520, tipo: 'triangle', t: 0.08, vol: 0.25}),
  quebra: () => nota(varia(500, 800), {ate: 200, t: 0.08}),
  vence: () => escala([523, 659, 784, 1047], 0.09, {tipo: 'triangle', t: 0.22, vol: 0.22}),
  morre: () => { escala([330, 247, 196, 131], 0.13, {tipo: 'sawtooth', t: 0.3, vol: 0.25}); ruido(180, {t: 0.7, vol: 0.6}); },
};

const ALTO_FALANTE = `<svg viewBox="0 0 12 10"><path d="M0 3h3v4H0zM3 2h1v6H3zM4 1h2v8H4z"/>
  <path class="ondas" d="M7 4h1v2H7zM8 2h1v1H8zM9 3h1v4H9zM8 7h1v1H8z"/>
  <path class="corte" d="M7 3h1v1H7zM10 3h1v1h-1zM8 4h2v2H8zM7 6h1v1H7zM10 6h1v1h-1z"/></svg>`;

// Há um botão na barra de tarefas e outro no player. Quem toca música escuta o evento 'mudo'.
export function montaSom(botoes) {
  const mostra = () => botoes.forEach(b => b.ariaPressed = !mudo);
  mudo = localStorage.mudo === '1';
  for (const b of botoes) {
    b.innerHTML = ALTO_FALANTE;
    b.title = b.ariaLabel = 'Som';
    b.onclick = () => {
      mudo = !mudo;
      localStorage.mudo = mudo ? '1' : '';
      mostra();
      dispatchEvent(new Event('mudo'));
      som.clica();
    };
  }
  mostra();

  let embaixo;
  addEventListener('pointerover', e => {
    const novo = e.target.closest('button');
    if (novo && novo !== embaixo && e.pointerType === 'mouse') som.passa();
    embaixo = novo;
  });
}
