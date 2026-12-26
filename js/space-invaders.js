import {som} from './som.js';

// Port do Space Invaders, feito em Java com LibGDX. Mesmas medidas e regras, com o y crescendo para baixo.
const LARGURA = 640, ALTURA = 480, L = 80, A = 40; // L e A: tamanho dos aliens e da nave
const COLUNAS = 6, TIPOS = [0, 1, 2, 2]; // um tipo por linha
const DESCE = 20, CHAO = 320; // alien que chega ao chão encerra o jogo
const NAVE = {y: 400, velocidade: 160}, TIRO = {l: 5, a: 15, velocidade: 300};
const TPS = 60, PASSO = 15, RECARGA = 1.5 * TPS; // os aliens andam a cada 15 ticks e atiram a cada 1,5 s

export const novaFase = (nivel = 1, vidas = 3, pontos = 0) => ({
  nivel, vidas, pontos, fim: '', x: LARGURA / 2, tiro: null, bombas: [], explosao: null,
  aliens: TIPOS.flatMap((tipo, i) => Array.from({length: COLUNAS}, (_, j) => ({tipo, x: L * j, y: i * A * 4 / 3}))),
  sentido: 1, velocidade: L * 4 * nivel, pose: 0, quadro: 0, recarga: 0,
});

const bate = (t, x, y) => t.x + TIRO.l > x && t.x < x + L && t.y < y + A && t.y + TIRO.a > y;

function andaAliens(p) {
  if (!p.aliens.length) return p.fim = 'passou';
  p.pose ^= 1;
  for (const a of p.aliens) a.x += p.velocidade * p.sentido / TPS;
  if (!p.aliens.some(a => p.sentido > 0 ? a.x + L >= LARGURA : a.x <= 0)) return;
  p.sentido *= -1;
  if (p.aliens.some(a => a.y + DESCE >= CHAO)) p.fim = 'perdeu';
  else for (const a of p.aliens) a.y += DESCE;
}

// direcao: -1, 0 ou 1. Devolve o que aconteceu, para os sons.
export function tick(p, direcao, atira) {
  const houve = [];
  p.x = Math.max(0, Math.min(p.x + direcao * NAVE.velocidade / TPS, LARGURA - L));
  if (atira && !p.tiro) { // um tiro por vez
    p.tiro = {x: p.x + L / 2, y: NAVE.y - TIRO.a};
    houve.push('laser');
  }

  p.quadro++;
  if (p.quadro === 10 && p.explosao) p.explosao.pose = 1;
  if (p.quadro === PASSO) {
    p.quadro = 0;
    p.explosao = null;
    andaAliens(p);
  }
  if (++p.recarga >= RECARGA && p.aliens.length) {
    p.recarga = 0;
    const a = p.aliens[Math.floor(Math.random() * p.aliens.length)];
    p.bombas.push({x: a.x + L / 2, y: a.y + A - TIRO.a});
    houve.push('laser');
  }

  if (p.tiro) {
    p.tiro.y -= TIRO.velocidade / TPS;
    const i = p.aliens.findIndex(a => bate(p.tiro, a.x, a.y));
    if (i >= 0) {
      const [a] = p.aliens.splice(i, 1);
      p.explosao = {x: a.x + A / 2, y: a.y, l: A, pose: 0};
      p.pontos += 100;
      p.velocidade += 20;
      houve.push('explosao');
    }
    if (i >= 0 || p.tiro.y + TIRO.a < 0) p.tiro = null;
  }
  p.bombas = p.bombas.filter(b => {
    b.y += TIRO.velocidade / TPS;
    if (!bate(b, p.x, NAVE.y)) return b.y < ALTURA;
    p.explosao = {x: p.x, y: NAVE.y, l: L, pose: 0};
    p.vidas--;
    houve.push('explosao');
  });
  if (!p.vidas) p.fim = 'perdeu';
  return houve;
}

export function montaSpaceInvaders(canvas, tocaTema) {
  const ctx = canvas.getContext('2d');
  const [sprites, logo] = ['img/invasores.png', 'img/space-invaders.png'].map(src => Object.assign(new Image(), {src}));
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const estrelas = Array.from({length: 50}, () => ({x: Math.random() * LARGURA, y: Math.random() * ALTURA}));
  const enfeite = {x: 100, y: 248, vx: 200 / TPS, vy: 150 / TPS}; // a nave que quica no menu
  const teclas = new Set();
  let p = null, tela = 'menu', dedo = null, antes, quadro;

  const sprite = (n, x, y, l, a, largura = 15) => ctx.drawImage(sprites, n * 16, 0, largura, 8, x, y, l, a);
  function texto(t, y, tamanho = 22.9, cor = '#fff', x = LARGURA / 2) {
    ctx.font = `${tamanho}px Noita, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = cor;
    ctx.fillText(t, x, y);
  }

  function pinta() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, LARGURA, ALTURA);
    ctx.fillStyle = '#fff';
    for (const e of estrelas) ctx.fillRect(e.x, e.y, 2, 2);
    if (tela === 'menu') {
      ctx.drawImage(sprites, 144, 0, 32, 32, enfeite.x, enfeite.y, 132, 132);
      ctx.drawImage(logo, (LARGURA - logo.width) / 2, 50);
      texto('NEW GAME <-', 330, 30.5);
    } else if (tela === 'jogo') {
      for (const a of p.aliens) sprite(a.tipo * 2 + p.pose, a.x, a.y, L, A);
      sprite(6, p.x, NAVE.y, L, A);
      ctx.fillStyle = '#fff';
      if (p.tiro) ctx.fillRect(p.tiro.x, p.tiro.y, TIRO.l, TIRO.a);
      ctx.fillStyle = '#78d61e';
      for (const b of p.bombas) ctx.fillRect(b.x, b.y, TIRO.l, TIRO.a);
      if (p.explosao) sprite(7 + p.explosao.pose, p.explosao.x, p.explosao.y, p.explosao.l, A, 8);
      for (let i = 0; i < p.vidas; i++) sprite(6, LARGURA - L / 2 * (i + 1), 450, L / 2, A / 2);
      texto(`Level: ${p.nivel}   Points: ${p.pontos}`, 468);
    } else {
      texto({passou: 'LEVEL COMPLETE', zerou: 'GAME COMPLETE', perdeu: 'GAME OVER'}[tela], 100, 45.8, '#f00');
      texto(`Points: ${p.pontos}`, 240);
      texto('Press ENTER to continue...', 400);
    }
  }

  function anda() {
    if (!calmo) for (const e of estrelas) {
      const eixo = tela === 'jogo' ? 'x' : 'y'; // de lado no jogo, na vertical nas outras telas
      e[eixo] += eixo === 'x' ? -5 : 5;
      if (e.x < 0) Object.assign(e, {x: LARGURA, y: Math.random() * ALTURA});
      if (e.y > ALTURA) Object.assign(e, {x: Math.random() * LARGURA, y: 0});
    }
    if (tela === 'menu' && !calmo) {
      enfeite.x += enfeite.vx;
      enfeite.y += enfeite.vy;
      if (enfeite.x < 0 || enfeite.x > LARGURA - 132) enfeite.vx *= -1;
      if (enfeite.y < 0 || enfeite.y > ALTURA - 132) enfeite.vy *= -1;
    }
    if (tela !== 'jogo') return;
    const alvo = dedo === null ? 0 : dedo - p.x - L / 2; // a nave vai até o dedo
    const direcao = teclas.has('dir') - teclas.has('esq') || (Math.abs(alvo) > 3 ? Math.sign(alvo) : 0);
    for (const nome of tick(p, direcao, teclas.has('tiro'))) som.arquivo(nome);
    if (!p.fim) return;
    tela = p.fim === 'passou' && p.nivel === 2 ? 'zerou' : p.fim;
    if (tela === 'perdeu') som.morre();
    else som.arquivo('fase-completa');
  }

  function anima(agora) {
    const ticks = Math.floor((agora - antes) * TPS / 1000);
    antes += ticks * 1000 / TPS;
    for (let i = 0; i < Math.min(ticks, 6); i++) anda(); // quem volta de outra aba não perde a vida
    pinta();
    quadro = requestAnimationFrame(anima);
  }
  // com a janela fechada, o jogo fica em pausa
  new IntersectionObserver(([{isIntersecting}]) => {
    cancelAnimationFrame(quadro);
    if (!isIntersecting) return;
    antes = performance.now();
    quadro = requestAnimationFrame(anima);
  }).observe(canvas);

  function continua() {
    if (tela === 'perdeu' || tela === 'zerou') return tela = 'menu';
    p = tela === 'passou' ? novaFase(2, p.vidas, p.pontos) : novaFase();
    tela = 'jogo';
    tocaTema();
  }

  const TECLAS = {a: 'esq', arrowleft: 'esq', d: 'dir', arrowright: 'dir', shift: 'tiro', ' ': 'tiro'};
  canvas.onkeydown = canvas.onkeyup = e => {
    const nome = TECLAS[e.key.toLowerCase()], desce = e.type === 'keydown';
    if (e.key === 'Enter' && desce && !e.repeat && tela !== 'jogo') continua();
    if (!nome) return;
    e.preventDefault();
    if (desce) teclas.add(nome);
    else teclas.delete(nome);
  };
  const segue = e => { if (e.pointerType !== 'mouse') dedo = e.offsetX / canvas.clientWidth * LARGURA; };
  canvas.onpointerdown = e => {
    if (tela !== 'jogo') return continua();
    teclas.add('tiro');
    segue(e);
  };
  canvas.onpointermove = e => dedo !== null && segue(e);
  canvas.onpointerup = canvas.onpointercancel = canvas.onblur = () => {
    teclas.clear();
    dedo = null;
  };
}
