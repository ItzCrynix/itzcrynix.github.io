import {mudo} from './som.js';

// Player de fundo: arquivos do site ou o vídeo oficial da faixa, no player do YouTube.
// Para trocar as músicas, edite a lista: [arquivo .mp3 ou o que vem depois de "v=" no link do YouTube, nome].
const MUSICAS = [
  ['audio/spacing-around.mp3', 'Spacing around'], // tema do Space Invaders: precisa ser a primeira
  ['gt68lSqpCUM', 'Enter the Caves'],
  ['s5iymL05PFc', "Daddy Long-Leg's Surprise"],
  ['xd-RUuolQ7k', 'Sweet Depths'],
  ['gPdhJgxWMT8', 'Teleport to Happier Times'],
  ['fbmJHudefOU', "There's Sand in My Wand"],
  ['WOplPqnG2CU', 'Beat of The Kosmos'],
  ['zocCCIoL4_M', 'Peace At Last'],
  ['NcpIbfZuvHk', 'Holy Mountain Theme'],
  ['RqyaXoyG_4w', 'Kick the Cart!'],
];
const YOUTUBE = 'https://www.youtube-nocookie.com';
const VOLUME = 30; // de 0 a 100
const ACABOU = 0;

export function montaMusica(cartao, lista, botaoSom) {
  const tela = cartao.querySelector('iframe'), titulo = cartao.querySelector('span');
  const [proxima, fecha] = cartao.querySelectorAll('button');
  const faixa = new Audio();
  faixa.volume = VOLUME / 100;
  faixa.muted = mudo;
  let atual = 0, falhas = 0, pronto = false;
  const manda = msg => tela.contentWindow.postMessage(JSON.stringify(msg), YOUTUBE);
  const comando = (func, ...args) => manda({event: 'command', func, args});

  function toca(i) {
    atual = i % MUSICAS.length;
    const [id, nome] = MUSICAS[atual];
    const arquivo = id.endsWith('.mp3');
    faixa.pause();
    tela.hidden = arquivo;
    if (arquivo) {
      if (pronto) comando('pauseVideo');
      faixa.src = id;
      faixa.play().catch(() => {}); // o erro de verdade chega em onerror
    } else if (pronto) comando('loadVideoById', id);
    else tela.src = `${YOUTUBE}/embed/${id}?enablejsapi=1&autoplay=1&mute=${+mudo}&origin=${location.origin}`;
    titulo.textContent = nome;
    cartao.hidden = false;
    localStorage.musica = '';
    [...lista.children].forEach((b, n) => b.ariaCurrent = n === atual);
  }

  lista.append(...MUSICAS.map(([, nome], i) => {
    const b = document.createElement('button');
    b.className = 'botao';
    b.textContent = nome;
    b.onclick = () => { falhas = 0; toca(i); };
    return b;
  }));
  proxima.onclick = () => { falhas = 0; toca(atual + 1); };
  fecha.onclick = () => {
    cartao.hidden = true;
    localStorage.musica = 'parada'; // vale para a próxima visita
    faixa.pause();
    if (pronto) comando('pauseVideo');
  };

  const pulaFalha = () => ++falhas < MUSICAS.length && toca(atual + 1);
  faixa.onplaying = () => falhas = 0;
  faixa.onended = () => toca(atual + 1);
  faixa.onerror = pulaFalha;

  tela.onload = () => {
    if (!tela.src) return;
    pronto = true;
    manda({event: 'listening'}); // a partir daqui o player avisa o que acontece
    comando('addEventListener', 'onError');
    comando('setVolume', VOLUME);
    comando(mudo ? 'mute' : 'unMute');
    if (cartao.hidden || tela.hidden) comando('pauseVideo'); // fechou ou trocou enquanto carregava
  };
  addEventListener('message', e => {
    if (e.origin !== YOUTUBE || e.source !== tela.contentWindow) return;
    const {event, info} = JSON.parse(e.data);
    if (tela.hidden) return; // tocando um arquivo
    if (event === 'onError') pulaFalha(); // vídeo fora do ar
    if (event !== 'infoDelivery') return;
    if (info?.playerState === 1) falhas = 0;
    if (info?.playerState === ACABOU) toca(atual + 1);
  });
  botaoSom.addEventListener('click', () => {
    faixa.muted = mudo;
    if (pronto) comando(mudo ? 'mute' : 'unMute');
  });

  // O navegador só deixa tocar depois do primeiro clique ou tecla. Em tela pequena, só pela janela de música ou pelo jogo.
  const gestos = innerWidth < 960 || localStorage.musica === 'parada' ? [] : ['click', 'keydown'];
  const comeca = () => {
    if (navigator.userActivation?.hasBeenActive === false) return;
    for (const g of gestos) removeEventListener(g, comeca);
    if (cartao.hidden) toca(0);
  };
  for (const g of gestos) addEventListener(g, comeca);

  return () => { // toca o tema do Space Invaders, a não ser que a pessoa tenha parado a música
    if (localStorage.musica !== 'parada' && (cartao.hidden || atual)) toca(0);
  };
}
