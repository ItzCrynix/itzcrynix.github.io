import {som} from './som.js';

// O Plantador de Árvores, meu jogo de 2022, com as regras do original. O campo tem 14x13 quadrados de 32px.
const COLUNAS = 14, LINHAS = 13, LADO = 32, ULTIMA_FASE = 6;
const META = fase => 20 + fase * 20;
const PASSOS = {w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0]};
const SETAS = {arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd'};

const sorteia = n => Math.floor(Math.random() * n);
const limita = (v, max) => Math.max(0, Math.min(v, max));
const anda = (quem, [dx, dy]) => {
  quem.x = limita(quem.x + dx, COLUNAS - 1);
  quem.y = limita(quem.y + dy, LINHAS - 1);
};
const lugar = ({x, y}) => y * COLUNAS + x;

export const novaFase = (fase = 1, recorde = 0) => ({
  fase, recorde, meta: META(fase), heroi: {x: 0, y: 0}, venceu: false,
  ogros: Array.from({length: fase < 3 ? 1 : 2}, () => ({x: 1 + sorteia(10), y: 1 + sorteia(10)})),
  arvores: new Map(), // lugar -> 0 ou 1, o tipo da árvore
});

// Devolve a partida, que é outra quando a fase muda.
export function tecla(p, k) {
  if (k === 'r') return novaFase(p.venceu ? 1 : p.fase, p.recorde);
  if (p.venceu) return p;
  if (k === ' ') {
    if (!p.arvores.has(lugar(p.heroi))) p.arvores.set(lugar(p.heroi), sorteia(2));
    p.recorde = Math.max(p.recorde, p.arvores.size);
    if (p.arvores.size < p.meta) return p;
    if (p.fase < ULTIMA_FASE) return novaFase(p.fase + 1, p.recorde);
    p.venceu = true;
  } else if (PASSOS[k]) {
    anda(p.heroi, PASSOS[k]);
    for (const o of p.ogros) { // os ogros só andam quando você anda
      anda(o, Object.values(PASSOS)[sorteia(4)]);
      p.arvores.delete(lugar(o));
    }
  }
  return p;
}

export function montaPlantador(canvas, controles) {
  const ctx = canvas.getContext('2d');
  const imagem = src => Object.assign(new Image(), {src, onload: pinta});
  let p = novaFase(), fim;
  const fundo = imagem('img/plantador-fundo.png'), sprites = imagem('img/plantador.png');

  function pinta() {
    if (p.venceu) return ctx.drawImage(fim, 0, 0);
    ctx.drawImage(fundo, 0, 0);
    const sprite = (n, x, y) => ctx.drawImage(sprites, n * LADO, 0, LADO, LADO, (x + 1) * LADO, (y + 1) * LADO, LADO, LADO);
    for (const [l, tipo] of p.arvores) sprite(tipo, l % COLUNAS, Math.floor(l / COLUNAS));
    sprite(2, p.heroi.x, p.heroi.y);
    for (const o of p.ogros) sprite(3, o.x, o.y);
    ctx.font = '22.9px Noita, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 5;
    const texto = (t, x, y, alinha) => {
      ctx.textAlign = alinha;
      ctx.strokeText(t, x, y);
      ctx.fillText(t, x, y);
    };
    texto(`Árvores: ${p.arvores.size}/${p.meta}`, 10, 24, 'left');
    texto(`Recorde: ${p.recorde}`, 502, 24, 'right');
    texto(`Fase ${p.fase}`, 502, 472, 'right');
  }

  function joga(k) {
    const antes = p, arvores = p.arvores.size;
    p = tecla(p, k);
    if (p.venceu) fim ??= imagem('img/plantador-fim.jpg'); // só baixa para quem zera
    if (p.venceu ? k === ' ' && arvores < p.meta : p.fase > antes.fase) som.vence();
    else if (p.arvores.size > arvores) som.planta();
    else if (p.arvores.size < arvores && k !== 'r') som.quebra();
    else if (PASSOS[k]) som.anda();
    pinta();
  }

  canvas.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = SETAS[e.key.toLowerCase()] ?? e.key.toLowerCase();
    if (!PASSOS[k] && k !== ' ' && k !== 'r') return;
    e.preventDefault();
    joga(k);
  };
  controles.onclick = e => e.target.value && joga(e.target.value);
  document.fonts.ready.then(pinta);
}
