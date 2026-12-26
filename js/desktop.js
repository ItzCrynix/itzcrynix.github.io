import {ICONES, pintaSprite, pintaTela} from './sprites.js';
import {TELAS} from './telas.js';
import {montaCemChance} from './cem-chance.js';
import {montaBlockDestroyer} from './block-destroyer.js';
import {montaSpaceInvaders} from './space-invaders.js';
import {montaPlantador} from './plantador.js';
import {montaMascote} from './mascote.js';
import {montaFundo, paredes} from './fundo.js';
import {montaSom, som} from './som.js';
import {montaMusica} from './musica.js';

const $ = id => document.getElementById(id);
const mesa = $('mesa');
const janelas = [...document.querySelectorAll('.janela')];

// ---- janelas ----
let topo = 1;
let focada;
function foca(j) {
  j.style.zIndex = ++topo;
  comentaTroca();
}

function comentaTroca() {
  const j = naFrente();
  if (j === focada) return;
  focada = j;
  // no celular, uma janela alta esconde a caveira
  const escondida = j.offsetWidth === mesa.clientWidth && j.getBoundingClientRect().bottom > $('dica').getBoundingClientRect().top;
  if (!escondida) caveira.comenta();
}

function move(j, x, y) {
  j.style.left = Math.max(0, Math.min(x, mesa.clientWidth - j.offsetWidth)) + 'px';
  j.style.top = Math.max(0, Math.min(y, mesa.clientHeight - j.offsetHeight)) + 'px';
}

function abre(j) {
  if (!j.open) {
    j.show();
    move(j, ...j.dataset.pos.split(','));
    som.abre();
  } else som.clica();
  foca(j);
  j.querySelector('canvas')?.focus();
  atualizaBarra();
}

function atualizaBarra() {
  $('abertas').replaceChildren(...janelas.filter(j => j.open).map(j => {
    const b = document.createElement('button');
    b.className = 'botao';
    b.textContent = j.id;
    b.onclick = () => abre(j);
    return b;
  }));
}

function arrasta(e) {
  if (e.target !== e.currentTarget) return; // clique no botão de fechar
  const barra = e.currentTarget, j = barra.parentElement;
  const dx = e.clientX - j.offsetLeft, dy = e.clientY - j.offsetTop;
  barra.setPointerCapture(e.pointerId);
  barra.onpointermove = m => move(j, m.clientX - dx, m.clientY - dy);
  barra.onlostpointercapture = () => barra.onpointermove = null;
}

function atalho(j) {
  const b = document.createElement('button');
  b.innerHTML = `<canvas data-icone="${j.dataset.icone}" width="8" height="8"></canvas><span>${j.id}</span>`;
  b.onclick = () => abre(j);
  return b;
}

for (const j of janelas) {
  j.ariaLabel = j.id;
  j.insertAdjacentHTML('afterbegin', `<header>${j.id}<button aria-label="Fechar ${j.id}">x</button></header>`);
  const barra = j.firstElementChild;
  barra.onpointerdown = arrasta;
  barra.lastElementChild.onclick = () => {
    som.fecha();
    j.close();
  };
  j.onclose = () => {
    atualizaBarra();
    focada = naFrente(); // fechar não pede comentário, só tira a dica que ficou velha
    caveira.cala();
  };
  j.addEventListener('pointerdown', e => e.target.closest('header button') || foca(j));

  if ('jogo' in j.dataset) $('submenu').lastElementChild.before(atalho(j)); // o último é "ver todos"
  else $('menu').append(atalho(j));
}
$('icones').append(atalho($('leia-me')));

$('menu').onclick = e => e.target.closest('[popovertarget]') || $('menu').hidePopover();
$('iniciar').onclick = $('menu').querySelector('[popovertarget]').onclick = som.clica;
$('ver-projetos').onclick = () => {
  som.clica();
  $('menu').showPopover();
  $('submenu').showPopover();
};
for (const b of document.querySelectorAll('[data-abre]')) b.onclick = () => abre($(b.dataset.abre));

addEventListener('resize', () => janelas.filter(j => j.open).forEach(j => move(j, j.offsetLeft, j.offsetTop)));

// ---- aparência ----
const pintaFundo = montaFundo($('fundo'), mesa);

let corIcones, quadro = 0;
function pintaIcones() {
  for (const c of document.querySelectorAll('canvas[data-icone]')) {
    const ctx = c.getContext('2d'), quadros = ICONES[c.dataset.icone];
    ctx.clearRect(0, 0, 8, 8);
    pintaSprite(ctx, quadros[quadro % quadros.length], 0, 0, corIcones);
  }
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => {
  quadro++;
  pintaIcones();
}, 500);

const cor = el => getComputedStyle(el).getPropertyValue('--titulo');
const botoesTema = $('temas').querySelectorAll('button');

function aplicaTema(tema) {
  document.body.dataset.tema = tema;
  corIcones = cor(document.body);
  pintaIcones();
  pintaFundo(TELAS[tema], corIcones);
  for (const b of botoesTema) b.ariaPressed = b.dataset.tema === tema;
}

for (const b of botoesTema) {
  pintaTela(b.firstChild.getContext('2d'), paredes(TELAS[b.dataset.tema]), cor(b));
  b.onclick = () => {
    aplicaTema(b.dataset.tema);
    som.tema();
  };
}

// ---- jogos ----
montaCemChance($('labirinto'), $('labirinto-controles'), nivel => aplicaTema('lab' + nivel)); // o sistema muda de cor junto com o nível

montaBlockDestroyer($('quadra'));

montaPlantador($('campo'), $('campo-controles'));

// ---- contato ----
$('botao-codigo').onclick = e => e.target.select();

// ---- som, música, mascote e relógio ----
montaSom($('som'));
const tocaTema = montaMusica($('tocador'), $('faixas'));
montaSpaceInvaders($('invasores'), tocaTema);

// Sem janela aberta, a caveira fala de coisas gerais; com alguma, só da que está na frente.
const DICAS = {
  geral: [
    'Os programas ficam no menu Iniciar.',
    'Clique no labirinto do fundo. Ele é mole.',
    'Eu vim de um jogo em assembly. É sério.',
    'As janelas arrastam pela barra de título.',
    'O alto-falante da barra cala tudo. Até eu.',
  ],
  'leia-me': ['Esse é o Cainan, o dono disto tudo.', 'Quer ver os jogos? Clique em Ver projetos.'],
  'cem-chance': [
    'Bater na parede também gasta passo.',
    'Morrer faz parte. As alavancas continuam puxadas.',
    'Suba uma escada e veja o sistema mudar de cor.',
    'Junte dinheiro. O coelho vende coisas boas.',
  ],
  'block-destroyer': ['No menu, as setas trocam a dificuldade.', 'O lado da raquete em que a bola bate decide para onde ela vai.', 'Quanto mais difícil, mais blocos.'],
  'space-invaders': [
    'Só dá para ter um tiro no ar. Mire bem.',
    'Cada alien que cai deixa os outros mais rápidos.',
    'A música foi o Cainan que fez.',
    'Não deixe eles chegarem perto do chão.',
  ],
  plantador: ['O ogro só anda quando você anda.', 'Plantar não gasta passo. Plante em todo lugar!', 'Na fase 3 aparece outro ogro.'],
  contato: ['Manda um oi! Ele responde.', 'Leve o botão para o seu site.'],
  'música': ['Se você parar a música, ela continua parada na próxima visita.', 'A primeira faixa é do Cainan.'],
  'aparência': ['Cada cor é um nível do 100 Chance.', 'Eu gosto do vermelho.'],
};
const naFrente = () => janelas.filter(j => j.open).sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
const caveira = montaMascote($('dica'), $('fala'), $('fala-leitor'), () => DICAS[naFrente()?.id ?? 'geral']);

const acertaRelogio = () => $('relogio').textContent = new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
acertaRelogio();
setInterval(acertaRelogio, 5000);

// ---- início ----
aplicaTema('lab1');
