import {mudo} from './som.js';

// Player de fundo: o vídeo oficial de cada faixa, no player do YouTube.
// Para trocar as músicas, edite a lista: [o que vem depois de "v=" no link do YouTube, nome].
const MUSICAS = [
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

export function montaMusica(janela, tela, lista, botaoSom) {
  let atual = 0, falhas = 0, parada = true, pronto = false;
  const manda = msg => tela.contentWindow.postMessage(JSON.stringify(msg), YOUTUBE);
  const comando = (func, ...args) => manda({event: 'command', func, args});

  function toca(i) {
    parada = false;
    atual = i % MUSICAS.length;
    const [id] = MUSICAS[atual];
    if (pronto) comando('loadVideoById', id);
    else tela.src = `${YOUTUBE}/embed/${id}?enablejsapi=1&autoplay=1&mute=${+mudo}&origin=${location.origin}`;
    [...lista.children].forEach((b, n) => b.ariaCurrent = n === atual);
  }

  lista.append(...MUSICAS.map(([, nome], i) => {
    const b = document.createElement('button');
    b.className = 'botao';
    b.textContent = nome;
    b.onclick = () => { falhas = 0; toca(i); };
    return b;
  }));

  tela.onload = () => {
    if (!tela.src) return;
    pronto = true;
    manda({event: 'listening'}); // a partir daqui o player avisa o que acontece
    comando('addEventListener', 'onError');
    comando('setVolume', VOLUME);
    comando(mudo ? 'mute' : 'unMute');
    if (parada) comando('pauseVideo'); // fechou a janela enquanto carregava
  };
  addEventListener('message', e => {
    if (e.origin !== YOUTUBE || e.source !== tela.contentWindow) return;
    const {event, info} = JSON.parse(e.data);
    if (event === 'onError' && ++falhas < MUSICAS.length) toca(atual + 1); // vídeo fora do ar
    if (event !== 'infoDelivery') return;
    if (info?.playerState === 1) falhas = 0;
    if (info?.playerState === ACABOU) toca(atual + 1);
  });

  // Janela aberta = música ligada, e a escolha vale para a próxima visita.
  janela.addEventListener('close', () => {
    parada = true;
    localStorage.musica = 'fechada';
    if (pronto) comando('pauseVideo');
  });
  // O navegador só deixa tocar depois do primeiro clique ou tecla. Abrir a janela também é um clique.
  for (const gesto of ['click', 'keydown']) addEventListener(gesto, () => {
    if (!parada || !janela.open || navigator.userActivation?.hasBeenActive === false) return;
    localStorage.musica = '';
    if (!tela.src) return toca(0);
    parada = false;
    if (pronto) comando('playVideo');
  });
  botaoSom.addEventListener('click', () => pronto && comando(mudo ? 'mute' : 'unMute'));
}
