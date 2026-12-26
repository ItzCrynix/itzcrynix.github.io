import {som} from './som.js';

// A caveira do 100 Chance redesenhada em 16x16. # branco, r vermelho, _ preto, espaço transparente.
const CORPO = [
  '  ############  ',
  '  ############  ',
  '####________####',
  '####________####',
  ...Array(6).fill('##____________##'),
  '################',
  '################',
  ...Array(4).fill('    ##    ##    '),
];
// Rostos de 10x6, encaixados a partir da linha 3 da cabeça
const ROSTOS = {
  normal: ['#________#', '_##____##_', '_##____##_', '_##____##_', '_##____##_', '__________'],
  piscando: ['#________#', '__________', '__________', '_##____##_', '__________', '__________'],
  feliz: ['#________#', '__________', '_##____##_', '#__#__#__#', '#__#__#__#', '__________'],
  surpreso: ['#________#', '###____###', '#_#____#_#', '#_#____#_#', '###____###', '__________'],
  bravo: ['#________#', '##______##', '_###__###_', '_rrr__rrr_', '__rr__rr__', '__________'],
  dormindo: ['#________#', '__________', '__________', '__________', '###____###', '__________'],
};
const CORES = {'#': '#fff', r: '#f00', _: '#000'};

const QUADRO = 120; // ms por quadro
const LETRA = 22; // ms por letra da fala
const LEITURA = 4000 / QUADRO; // o balão some 4 s depois da última letra
const SONO = 25000 / QUADRO; // dorme depois de 25 s sem ninguém mexer com ela
const SILENCIO = 5000 / QUADRO; // e não cochila na troca de faixa

// `dicas` devolve a lista do momento; `temMusica`, se há música para dançar
export function montaMascote(botao, balao, leitor, dicas, temMusica) {
  const canvas = botao.firstElementChild, ctx = canvas.getContext('2d');
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  let quadro = 0, humor = 'normal', ate = 0, ultima = 0, texto = '', ditas = 0, cliques = [], danca = false, dancou = -SILENCIO;

  function fica(novo, ms) {
    humor = novo;
    ate = quadro + ms / QUADRO;
    ultima = quadro;
  }

  function diz(frase) {
    texto = frase;
    ultima = quadro;
    ditas = semMovimento.matches ? frase.length : 0;
    pintaFala();
    leitor.textContent = frase; // o leitor de tela recebe a frase inteira, não letra por letra
  }

  function pintaFala() {
    balao.hidden = !texto;
    balao.firstElementChild.textContent = texto.slice(0, ditas);
    balao.lastElementChild.textContent = texto.slice(ditas); // invisível, mas já reserva o tamanho do balão
  }

  function fala() {
    if (ditas >= texto.length) return;
    if (ditas % 3 === 0) som.fala(); // um som por letra viraria um zumbido
    ditas++;
    ultima = quadro;
    pintaFala();
  }

  function rosto() {
    if (humor === 'normal' && danca && quadro % 32 < 16) return 'feliz';
    if (humor === 'normal' && quadro % 30 === 0) return 'piscando';
    return humor;
  }

  function pinta() {
    const r = ROSTOS[rosto()];
    const linhas = CORPO.map((l, y) => y > 2 && y < 9 ? l.slice(0, 3) + r[y - 3] + l.slice(13) : l);
    ctx.clearRect(0, 0, 16, 16);
    linhas.forEach((l, y) => [...l].forEach((c, x) => {
      if (!CORES[c]) return;
      ctx.fillStyle = CORES[c];
      ctx.fillRect(x, y, 1, 1);
    }));
    botao.dataset.humor = humor !== 'normal' ? humor : ditas < texto.length ? 'falando' : danca ? 'dancando' : humor;
  }

  function avanca() {
    quadro++;
    if (texto && quadro - ultima > LEITURA) diz('');
    danca = temMusica();
    if (danca) dancou = quadro;
    if (danca && humor === 'dormindo') diz('');
    if ((danca || humor !== 'dormindo') && quadro > ate) humor = 'normal';
    if (humor === 'normal' && quadro - ultima > SONO && quadro - dancou > SILENCIO) {
      humor = 'dormindo';
      diz('zzz...');
      ditas = texto.length;
      pintaFala();
    }
    pinta();
  }

  function falaDica() {
    const lista = dicas();
    diz(lista[0]);
    lista.push(lista.shift()); // da próxima vez, a seguinte
  }

  botao.onpointerenter = () => {
    if (humor === 'dormindo') {
      fica('surpreso', 700);
      diz('Hã? Eu não estava dormindo.');
    } else if (humor === 'normal') {
      fica('feliz', 900);
    }
  };

  botao.onclick = () => {
    const agora = Date.now();
    cliques = [...cliques.filter(t => agora - t < 2500), agora];
    if (cliques.length > 4) {
      fica('bravo', 2500);
      som.irrita();
      diz('Você irritou os deuses!');
      return;
    }
    fica('surpreso', 300);
    som.pula();
    falaDica();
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
  setInterval(fala, LETRA);

  return {
    comenta() {
      fica('normal', 0); // acorda, se estava dormindo
      falaDica();
    },
    cala: () => diz(''),
  };
}
