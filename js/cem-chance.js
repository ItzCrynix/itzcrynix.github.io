// Port do 100 Chance. As regras seguem semchance.asm, inclusive o custo de bater na parede.
import {TELAS} from './telas.js';
import {glifo, pintaSprite, pintaTela} from './sprites.js';
import {som} from './som.js';

const NASCE = [, 82, 997, 562, 517]; // posição inicial em cada nível
const DIRECAO = {w: -40, s: 40, a: -1, d: 1};
const PRECOS = [15, 20, 80, 40];
const CONTADOR = 0, OURO = 1, DINAMITE = 2, BOTAS = 3;
const PAREDE = 14, OLHO = 15, ESCADA = 25, ALAVANCA = 26, ALAVANCA_PUXADA = 27, DINHEIRO = 36; // até 14 é parede ou portão
const LOJA = [20, 21, 22, 124];

export const novoJogo = () => ({
  tela: 'start', nivel: 1, mapa: [...TELAS.lab1], pos: NASCE[1],
  maxPassos: 100, passos: 100, pontos: 50000, grana: 0, itens: [false, false, false, false],
});

export function tecla(j, k) {
  if (j.tela === 'lab') {
    if (DIRECAO[k]) anda(j, j.pos + DIRECAO[k]);
  } else if (k === '0') {
    if (j.tela.startsWith('end')) Object.assign(j, novoJogo());
    else {
      if (j.tela === 'deathScreen') renasce(j); // o mapa continua como estava
      j.tela = 'lab';
    }
  } else if (j.tela.startsWith('market')) compra(j, k - 1);
}

function renasce(j) {
  j.pos = NASCE[j.nivel];
  j.passos = j.maxPassos;
}

function compra(j, item) {
  if (!(j.grana >= PRECOS[item]) || j.itens[item]) return;
  j.grana -= PRECOS[item];
  j.itens[item] = true;
  if (item === BOTAS) j.maxPassos = 125;
}

function anda(j, destino) {
  const celula = j.mapa[destino], c = celula % 128, cor = celula - c;

  if (c === ALAVANCA) {
    j.mapa[destino]++;
    j.mapa = j.mapa.map(v => v === cor + 13 || v === cor + 14 ? 0 : v); // abre os portões da mesma cor
  } else if (c === ESCADA) {
    j.mapa = [...TELAS['lab' + ++j.nivel]];
    renasce(j);
  } else if (LOJA.includes(c)) {
    j.tela = j.nivel === 1 ? 'market1' : 'market2';
  } else if (c === DINHEIRO) {
    j.grana += j.itens[OURO] ? 5 : 3;
    j.mapa[destino] = 0;
    j.pos = destino;
  } else if (c === 0 || c > PAREDE && c !== ALAVANCA_PUXADA) {
    j.pos = destino;
  }

  j.pontos = Math.max(0, j.pontos - (j.itens[CONTADOR] ? 10 : 25));
  if (c === OLHO) j.tela = j.itens[DINAMITE] ? 'end2' : 'end1';
  else if (j.passos === 0) j.tela = 'deathScreen';
  else j.passos--;
}

function pinta(ctx, j) {
  const noLabirinto = j.tela === 'lab';
  const celulas = noLabirinto ? [...j.mapa.slice(0, 1080), ...TELAS.baseScreen.slice(1080)] : [...TELAS[j.tela]];
  const escreve = (pos, n) => [...String(n)].forEach((d, i) => celulas[pos + i] = d.charCodeAt());
  if (noLabirinto) {
    escreve(1128, j.passos);
    escreve(1140, j.nivel);
    escreve(1150, j.pontos);
    escreve(1190, j.grana);
  } else if (j.tela.startsWith('market')) escreve(487, j.grana);
  else if (j.tela.startsWith('end')) escreve(73, j.pontos);

  pintaTela(ctx, celulas);
  if (noLabirinto) pintaSprite(ctx, glifo(30 + j.passos % 2), j.pos % 40 * 8, (j.pos / 40 | 0) * 8, '#fff');
}

function toca(antes, j) {
  if (j.tela !== antes.tela) (j.tela === 'deathScreen' ? som.morre : j.tela.startsWith('end') ? som.vence : som.abre)();
  else if (j.nivel !== antes.nivel) som.vence();
  else if (j.grana !== antes.grana) som.ouro();
  else if (j.mapa !== antes.mapa) som.puxa(); // só alavanca e escada trocam o mapa inteiro
  else if (j.pos !== antes.pos) som.anda();
  else if (j.passos !== antes.passos) som.bate();
}

const SETAS = {arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd'};

export function montaCemChance(canvas, controles, aoMudarNivel) {
  const j = novoJogo(), ctx = canvas.getContext('2d');
  const aperta = k => {
    const antes = {...j};
    tecla(j, k);
    pinta(ctx, j);
    toca(antes, j);
    if (j.nivel !== antes.nivel) aoMudarNivel(j.nivel);
  };
  canvas.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = SETAS[e.key.toLowerCase()] ?? e.key.toLowerCase();
    if (!/^[wasd0-4]$/.test(k)) return;
    e.preventDefault();
    aperta(k);
  };
  canvas.onclick = () => aperta('0'); // no labirinto, 0 não faz nada
  controles.onclick = e => e.target.value && aperta(e.target.value);
  pinta(ctx, j);
}
