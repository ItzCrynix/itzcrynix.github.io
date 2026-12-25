// A caveira do 100 Chance redesenhada em 16x16. # branco, r vermelho, _ preto, espaço transparente.
const CORPO = [
  '  ############  ',
  '  ############  ',
  '####________####',
  '####________####',
  ...Array(6).fill('##____________##'),
  '################',
  '################',
];
const PERNAS = [
  ['    ##    ##    ', '    ##    ##    ', '    ##    ##    ', '    ##    ##    '],
  ['    ##    ##    ', '    ##    ##    ', '    ##      ##  ', '    ##      ##  '],
];
// Rostos de 10x6, encaixados a partir da linha 3 da cabeça
const ROSTOS = {
  normal: ['#________#', '_##____##_', '_##____##_', '_##____##_', '_##____##_', '__________'],
  piscando: ['#________#', '__________', '__________', '_##____##_', '__________', '__________'],
  falando: ['#________#', '_##____##_', '_##____##_', '__________', '___####___', '___####___'],
  feliz: ['#________#', '__#____#__', '_#_#__#_#_', '__________', '__#____#__', '___####___'],
  surpreso: ['#________#', '###____###', '#_#____#_#', '###____###', '__________', '____##____'],
  bravo: ['#________#', '##______##', '_###__###_', '_rr____rr_', '__________', '__######__'],
  dormindo: ['#________#', '__________', '__________', '###____###', '__________', '____##____'],
};
const CORES = {'#': '#fff', r: '#f00', _: '#000'};

const QUADRO = 120; // ms por quadro
const SONO = 25000 / QUADRO; // dorme depois de 25 s sem ninguém mexer com ela

export function montaMascote(botao, balao, leitor, dicas) {
  const canvas = botao.firstElementChild, ctx = canvas.getContext('2d');
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  let quadro = 0, humor = 'normal', ate = 0, ultima = 0, texto = '', ditas = 0, dica = 0, cliques = [];

  function fica(novo, ms) {
    humor = novo;
    ate = quadro + ms / QUADRO;
    ultima = quadro;
  }

  function diz(frase) {
    texto = frase;
    ditas = semMovimento.matches ? frase.length : 0;
    leitor.textContent = frase; // o leitor de tela recebe a frase inteira, não letra por letra
  }

  function rosto() {
    if (humor === 'normal' && ditas < texto.length) return quadro % 4 < 2 ? 'falando' : 'normal';
    if (humor === 'normal' && quadro % 30 === 0) return 'piscando';
    return humor;
  }

  function pinta() {
    const r = ROSTOS[rosto()];
    const cabeca = CORPO.map((l, y) => y > 2 && y < 9 ? l.slice(0, 3) + r[y - 3] + l.slice(13) : l);
    ctx.clearRect(0, 0, 16, 16);
    [...cabeca, ...PERNAS[humor === 'dormindo' ? 0 : (quadro >> 2) % 2]].forEach((l, y) => [...l].forEach((c, x) => {
      if (!CORES[c]) return;
      ctx.fillStyle = CORES[c];
      ctx.fillRect(x, y, 1, 1);
    }));
    balao.firstElementChild.textContent = texto.slice(0, ditas);
    balao.lastElementChild.textContent = texto.slice(ditas); // invisível, mas já reserva o tamanho do balão
    botao.dataset.humor = humor === 'normal' && ditas < texto.length ? 'falando' : humor;
  }

  function avanca() {
    quadro++;
    if (ditas < texto.length) {
      ditas += 2;
      ultima = quadro;
    }
    if (humor !== 'dormindo' && quadro > ate) humor = 'normal';
    if (humor === 'normal' && quadro - ultima > SONO) {
      humor = 'dormindo';
      diz('zzz...');
      ditas = texto.length;
    }
    pinta();
  }

  botao.onpointerenter = () => {
    if (humor === 'dormindo') {
      fica('surpreso', 700);
      diz('Hã? Eu não estava dormindo.');
    } else if (humor === 'normal') fica('feliz', 900);
  };

  botao.onclick = () => {
    const agora = Date.now();
    cliques = [...cliques.filter(t => agora - t < 2500), agora];
    if (cliques.length > 4) {
      fica('bravo', 2500);
      diz('Ei! Para de me cutucar!');
      return;
    }
    fica('surpreso', 300);
    diz(dicas[dica++ % dicas.length]);
    if (!semMovimento.matches) canvas.animate([
      {transform: 'none'},
      {transform: 'scale(1.3, .65)', offset: .15}, // achata
      {transform: 'translateY(-34px) scale(.8, 1.25)', offset: .45}, // estica
      {transform: 'scale(1.25, .75)', offset: .75},
      {transform: 'translateY(-6px) scale(.96, 1.06)', offset: .88},
      {transform: 'none'},
    ], {duration: 520, easing: 'ease-out'});
  };

  diz('Oi! Clica em mim para uma dica.');
  pinta();
  setInterval(avanca, QUADRO);
}
