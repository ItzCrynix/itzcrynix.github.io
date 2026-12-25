import {som} from './som.js';

// Ouro que cai como no Noita: cada pixel desce, escorrega pelos lados e empilha.
const LADO = 4; // tamanho do grão na tela
const MAXIMO = 2500;
const OURO = ['#ffe08a', '#f5c542', '#d99a1c'];

export function novaAreia(largura, altura, maximo = MAXIMO) {
  const ocupado = new Set(), chave = (x, y) => y * largura + x;
  const livre = (x, y) => x >= 0 && x < largura && y < altura && !ocupado.has(chave(x, y));
  const areia = {graos: []};

  areia.poe = (x, y) => {
    if (y < 0 || !livre(x, y)) return;
    ocupado.add(chave(x, y));
    areia.graos.push({x, y, cor: OURO[Math.floor(Math.random() * 3)]});
    if (areia.graos.length > maximo) {
      const antigo = areia.graos.shift();
      ocupado.delete(chave(antigo.x, antigo.y));
    }
  };

  // Devolve se algum grão se mexeu.
  areia.passo = () => {
    let mexeu = false;
    for (const g of areia.graos) {
      const lado = Math.random() < 0.5 ? 1 : -1;
      const x = [g.x, g.x + lado, g.x - lado].find(x => livre(x, g.y + 1));
      if (x === undefined) continue;
      ocupado.delete(chave(g.x, g.y));
      g.x = x;
      g.y++;
      ocupado.add(chave(g.x, g.y));
      mexeu = true;
    }
    return mexeu;
  };
  return areia;
}

export function montaAreia(canvas, mesa) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  let areia, ponteiro, rodando = false;

  function ajusta() {
    canvas.width = mesa.clientWidth;
    canvas.height = mesa.clientHeight;
    areia = novaAreia(Math.floor(canvas.width / LADO), Math.floor(canvas.height / LADO));
  }

  function jorra() {
    if (Math.random() < 0.2) som.ouro();
    for (let i = 0; i < 4; i++) {
      areia.poe(Math.floor(ponteiro.x / LADO + Math.random() * 7 - 3), Math.floor(ponteiro.y / LADO + Math.random() * 5 - 2));
    }
  }

  function anima() {
    if (ponteiro) jorra();
    let mexeu = false;
    for (let i = 0; i < 3; i++) mexeu = areia.passo() || mexeu;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const g of areia.graos) {
      ctx.fillStyle = g.cor;
      ctx.fillRect(g.x * LADO, g.y * LADO, LADO, LADO);
    }
    rodando = mexeu || !!ponteiro;
    if (rodando) requestAnimationFrame(anima);
  }

  const segue = e => ponteiro = {x: e.clientX, y: e.clientY};
  mesa.addEventListener('pointerdown', e => {
    if (e.target !== mesa) return; // só no papel de parede
    segue(e);
    jorra(); // um clique rápido também solta ouro
    if (!rodando) requestAnimationFrame(anima);
    rodando = true;
  });
  addEventListener('pointermove', e => ponteiro && segue(e));
  for (const fim of ['pointerup', 'pointercancel']) addEventListener(fim, () => ponteiro = null);
  addEventListener('resize', ajusta);
  ajusta();
}
