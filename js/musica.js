import {mudo} from './som.js';

// Player de fundo: arquivos do site ou o vídeo oficial da faixa, no player do YouTube.
// Para trocar as músicas, edite a lista: [arquivo .mp3 ou o que vem depois de "v=" no link do YouTube, nome].
const MUSICAS = [
  ['audio/spacing-around.mp3', 'Spacing around'], // tema do Space Invaders: precisa ser a primeira
  ['mbkEfHwHlBs', 'Secret of the Forest - Chrono Trigger'],
  ['cMuiPbp6nXY', 'Special 8 - Super Mario 3D Land'],
  ['d-T0kTbZ474', 'Underwater - New Super Mario Bros. Wii'],
  ['oTu4WcpB9Iw', 'Mii Editor - Mii Maker (Wii U)'],
  ['YQhHpGJvO5w', 'Café - Rhythm Heaven Fever'],
  ['NcpIbfZuvHk', 'Holy Mountain Theme - Noita'],
  ['UV7Dk3Bo0rE', "It's TV Time! (1984 Synth Funk/G-Funk Mix) - Deltarune"],
  ['e7JHrEbnH78', 'Bargain Bin Boys - OMORI'],
];
const YOUTUBE = 'https://www.youtube-nocookie.com';
const VOLUME = 30; // de 0 a 100
const ACABOU = 0;

const relogio = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function montaMusica(player, lista) {
  const acha = seletor => player.querySelector(seletor);
  const tela = acha('iframe'), barra = acha('input'), botaoToca = acha('.toca'), [passou, falta] = player.querySelectorAll('time');
  const titulo = acha('span');
  const faixa = new Audio();
  faixa.volume = VOLUME / 100;
  faixa.muted = mudo;
  let atual = -1, falhas = 0, pronto = false, tocando = false, tempo = 0, duracao = 0;
  const manda = msg => tela.contentWindow.postMessage(JSON.stringify(msg), YOUTUBE);
  const comando = (func, ...args) => pronto && manda({event: 'command', func, args});
  const ehArquivo = () => tela.hidden;

  function mostraTempo(t, d) {
    [tempo, duracao] = [t, d || 0];
    barra.disabled = !duracao;
    barra.max = duracao || 1;
    barra.value = tempo;
    barra.style.setProperty('--passou', `${duracao ? tempo / duracao * 100 : 0}%`);
    barra.ariaValueText = passou.textContent = relogio(tempo);
    falta.textContent = '-' + relogio(Math.max(0, duracao - tempo));
  }
  function mostraTocando(sim) {
    tocando = sim;
    botaoToca.ariaLabel = sim ? 'Pausar' : 'Tocar';
    player.classList.toggle('tocando', sim);
  }
  // título que não cabe desliza, como num <marquee>; o CSS repete o nome para emendar a volta
  function mede() {
    player.classList.remove('passa');
    player.classList.toggle('passa', titulo.offsetWidth > titulo.parentElement.clientWidth);
  }
  function mostraNome(nome) {
    titulo.textContent = titulo.dataset.nome = nome;
    titulo.style.animationDuration = `${nome.length / 4}s`;
    mede();
  }
  mostraNome(MUSICAS[0][1]);
  new ResizeObserver(mede).observe(titulo.parentElement);
  document.fonts.ready.then(mede);

  function toca(i) {
    atual = (i + MUSICAS.length) % MUSICAS.length;
    const [id, nome] = MUSICAS[atual];
    faixa.pause();
    tela.hidden = id.endsWith('.mp3');
    if (ehArquivo()) {
      comando('pauseVideo');
      faixa.src = id;
      faixa.play().catch(() => {}); // o erro de verdade chega em onerror
    } else if (pronto) comando('loadVideoById', id);
    else tela.src = `${YOUTUBE}/embed/${id}?enablejsapi=1&autoplay=1&mute=${+mudo}&origin=${location.origin}`;
    mostraNome(nome);
    localStorage.musica = '';
    mostraTocando(false); // até a faixa nova começar
    mostraTempo(0, 0);
    [...lista.children].forEach((b, n) => b.ariaCurrent = n === atual);
  }
  function escolhe(i) {
    falhas = 0;
    toca(i);
  }
  function para() {
    localStorage.musica = 'parada'; // vale para a próxima visita
    faixa.pause();
    comando('pauseVideo');
  }

  lista.append(...MUSICAS.map(([, nome], i) => {
    const b = document.createElement('button');
    b.className = 'botao';
    b.textContent = nome;
    b.onclick = () => escolhe(i);
    return b;
  }));
  acha('.volta').onclick = () => escolhe(atual - 1);
  acha('.avanca').onclick = () => escolhe(atual + 1);
  botaoToca.onclick = () => {
    if (atual < 0) return toca(0);
    if (tocando) return para();
    localStorage.musica = '';
    if (ehArquivo()) faixa.play().catch(() => {});
    else comando('playVideo');
  };
  barra.oninput = () => {
    if (ehArquivo()) faixa.currentTime = barra.value;
    else comando('seekTo', +barra.value, true);
    mostraTempo(+barra.value, duracao);
  };

  const pulaFalha = () => ++falhas < MUSICAS.length && toca(atual + 1);
  faixa.onplaying = () => {
    falhas = 0;
    mostraTocando(true);
  };
  faixa.onpause = () => ehArquivo() && mostraTocando(false);
  faixa.ontimeupdate = () => ehArquivo() && mostraTempo(faixa.currentTime, faixa.duration);
  faixa.onended = () => toca(atual + 1);
  faixa.onerror = pulaFalha;

  tela.onload = () => {
    if (!tela.src) return;
    pronto = true;
    manda({event: 'listening'}); // a partir daqui o player avisa o que acontece
    comando('addEventListener', 'onError');
    comando('setVolume', VOLUME);
    comando(mudo ? 'mute' : 'unMute');
    if (localStorage.musica === 'parada' || ehArquivo()) comando('pauseVideo'); // parou ou trocou enquanto carregava
  };
  addEventListener('message', e => {
    if (e.origin !== YOUTUBE || e.source !== tela.contentWindow || ehArquivo()) return;
    const {event, info} = JSON.parse(e.data);
    if (event === 'onError') pulaFalha(); // vídeo fora do ar
    if (event !== 'infoDelivery' || !info) return;
    if (info.playerState === 1) falhas = 0;
    if (info.playerState !== undefined) mostraTocando([1, 3].includes(info.playerState)); // 3: carregando um trecho
    if (info.currentTime !== undefined || info.duration) mostraTempo(info.currentTime ?? tempo, info.duration ?? duracao);
    if (info.playerState === ACABOU) toca(atual + 1);
  });
  addEventListener('mudo', () => {
    faixa.muted = mudo;
    comando(mudo ? 'mute' : 'unMute');
  });

  // O navegador só deixa tocar depois do primeiro clique ou tecla. Em tela pequena, só se a pessoa pedir.
  const gestos = innerWidth < 960 || localStorage.musica === 'parada' ? [] : ['click', 'keydown'];
  const comeca = () => {
    if (navigator.userActivation?.hasBeenActive === false) return;
    for (const g of gestos) removeEventListener(g, comeca);
    if (atual < 0) toca(0);
  };
  for (const g of gestos) addEventListener(g, comeca);

  return () => { // toca o tema do Space Invaders, a não ser que a pessoa tenha parado a música
    if (localStorage.musica !== 'parada' && atual) toca(0);
  };
}
