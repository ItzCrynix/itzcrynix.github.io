import {ICONES, pintaSprite, pintaTela} from './sprites.js';
import {TELAS} from './telas.js';
import {brainfuck} from './brainfuck.js';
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
const foca = j => j.style.zIndex = ++topo;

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
  j.onclose = atualizaBarra;
  j.addEventListener('pointerdown', () => foca(j));

  const b = atalho(j);
  if (j.id === 'projetos') { // no menu ele é uma pasta, que abre ao lado
    b.setAttribute('popovertarget', 'submenu');
    b.onclick = som.clica;
  }
  $(j.dataset.menu ?? 'menu').append(b);
}
$('icones').append(atalho($('leia-me')));

// o submenu junta os programas, os links do GitHub e a janela com a lista toda
$('submenu').append(...[...$('repositorios').querySelectorAll('li > a')].map(a => {
  const link = a.cloneNode();
  link.innerHTML = `<canvas data-icone="doc" width="8" height="8"></canvas><span>${a.textContent}</span>`;
  return link;
}), atalho($('projetos')));
$('submenu').lastElementChild.lastElementChild.textContent = 'ver todos';
$('menu').onclick = e => e.target.closest('[popovertarget]') || $('menu').hidePopover();
$('iniciar').onclick = som.clica;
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
    som.vence();
  };
}

// ---- jogos ----
montaCemChance($('labirinto'), $('labirinto-controles'), nivel => aplicaTema('lab' + nivel)); // o sistema muda de cor junto com o nível

montaBlockDestroyer($('quadra'), $('dificuldades'), $('placar'));

montaPlantador($('campo'), $('campo-controles'));

// ---- brainfuck e calculadora ----
const tenta = f => { try { return f(); } catch (e) { return 'Erro: ' + e.message; } };

$('bf-executar').onclick = () => {
  som.clica();
  $('bf-saida').value = tenta(() => brainfuck($('bf-fonte').value, $('bf-entrada').value) || '(sem saída)');
};

const OPERACOES = {soma: (a, b) => a + b, igual: (a, b) => a === b, maior: (a, b) => a > b, menor: (a, b) => a < b};
$('calc-operacoes').onclick = e => {
  const opera = OPERACOES[e.target.value];
  if (!opera) return;
  som.clica();
  const numeros = [$('calc-a').value.trim(), $('calc-b').value.trim()];
  const r = numeros.every(n => /^-?\d+$/.test(n)) ? opera(...numeros.map(BigInt)) : 'Use só números inteiros.';
  $('calc-saida').value = r === true ? 'verdadeiro' : r === false ? 'falso' : r;
};

// ---- som, música, mascote e relógio ----
montaSom($('som'));
const tocaTema = montaMusica($('tocador'), $('faixas'), $('som'));
montaSpaceInvaders($('invasores'), tocaTema);

montaMascote($('dica'), $('fala'), $('fala-leitor'), [
  'Os programas ficam no menu Iniciar.',
  'No 100 Chance, bater na parede também gasta passo.',
  'Morrer faz parte. As alavancas continuam puxadas.',
  'Suba uma escada no labirinto e veja o sistema mudar de cor.',
  'Troque a cor do sistema em aparência.',
  'O brainfuck fica na pasta projetos. Escreva seu próprio programa.',
  'Clique no labirinto do fundo. Ele é mole.',
  'A música do Space Invaders foi o Cainan que fez.',
  'As janelas arrastam pela barra de título.',
  'A lixeira guarda projetos de 2021.',
]);

const acertaRelogio = () => $('relogio').textContent = new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
acertaRelogio();
setInterval(acertaRelogio, 5000);

// ---- início ----
aplicaTema('lab1');
for (const j of janelas) if (j.open) move(j, ...j.dataset.pos.split(','));
atualizaBarra();
