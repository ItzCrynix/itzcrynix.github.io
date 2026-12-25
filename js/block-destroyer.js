import {som} from './som.js';

// Port do Block Destroyer, feito em pygame. Medidas em pixels e velocidades por tick, como no original.
const LARGURA = 640, ALTURA = 480, RAIO = 10;
const RAQUETE = {largura: 192, altura: 10, y: 460, velocidade: 2};
const TICKS_POR_MS = 0.36; // o original roda a 360 ticks por segundo

const sorteia = () => Math.random() * 0.7 + 0.3;
const limita = (v, min, max) => Math.max(min, Math.min(v, max));

// dificuldade de 0 a 2: quanto maior, mais blocos
export function novaPartida(dificuldade) {
  const quantos = () => dificuldade + 3 + Math.floor(Math.random() * 2);
  const colunas = quantos(), linhas = quantos(), l = LARGURA / colunas, a = ALTURA * 0.4 / linhas;
  return {
    fim: '', direcao: 0, x: (LARGURA - RAQUETE.largura) / 2,
    bola: {x: LARGURA / 2, y: ALTURA / 2, vx: sorteia(), vy: 0.7},
    blocos: Array.from({length: colunas * linhas}, (_, i) => ({
      x: i % colunas * l, y: Math.floor(i / colunas) * a, l, a, cor: `hsl(${Math.random() * 360} 75% 55%)`,
    })),
  };
}

const moveRaquete = (p, x) => p.x = limita(x, 0, LARGURA - RAQUETE.largura);
const toca = (b, x, y, l, a) => b.x + RAIO > x && b.x - RAIO < x + l && b.y + RAIO > y && b.y - RAIO < y + a;

export function tick(p) {
  const b = p.bola;
  moveRaquete(p, p.x + p.direcao * RAQUETE.velocidade);
  b.x += b.vx;
  b.y += b.vy;
  if (b.x < RAIO || b.x > LARGURA - RAIO) {
    b.x = limita(b.x, RAIO, LARGURA - RAIO);
    b.vx = -b.vx;
  }
  if (b.y < RAIO) b.vy = Math.abs(b.vy);
  if (b.y > RAQUETE.y) return p.fim = 'perdeu';

  // só rebate descendo, senão a bola treme presa na raquete
  if (b.vy > 0 && toca(b, p.x, RAQUETE.y, RAQUETE.largura, RAQUETE.altura)) {
    b.vy = -b.vy;
    b.vx = b.x < p.x + RAQUETE.largura / 2 ? -sorteia() : sorteia();
  }

  const i = p.blocos.findIndex(k => toca(b, k.x, k.y, k.l, k.a));
  if (i < 0) return;
  const [batido] = p.blocos.splice(i, 1);
  if (b.y >= batido.y && b.y <= batido.y + batido.a) b.vx = -b.vx;
  else b.vy = -b.vy;
  if (!p.blocos.length) p.fim = 'venceu';
}

export function montaBlockDestroyer(canvas, menu, placar) {
  const ctx = canvas.getContext('2d'), logo = new Image();
  let p, antes, quadro;
  logo.onload = () => p || ctx.drawImage(logo, (LARGURA - logo.width) / 2, (ALTURA - logo.height) / 2);
  logo.src = 'img/block-destroyer.png';

  function pinta() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, LARGURA, ALTURA);
    for (const k of p.blocos) {
      ctx.fillStyle = k.cor;
      ctx.fillRect(k.x, k.y, k.l, k.a);
    }
    ctx.fillStyle = '#fff';
    ctx.fillRect(p.x, RAQUETE.y, RAQUETE.largura, RAQUETE.altura);
    ctx.beginPath();
    ctx.arc(p.bola.x, p.bola.y, RAIO, 0, 7);
    ctx.fill();
  }

  function anima(agora) {
    if (!canvas.offsetParent) return; // janela fechada
    const ticks = Math.floor((agora - antes) * TICKS_POR_MS);
    antes += ticks / TICKS_POR_MS;
    // no máximo 100 ms por quadro: quem volta de outra aba não perde a bola
    const blocos = p.blocos.length, descia = p.bola.vy > 0;
    for (let i = 0; i < Math.min(ticks, 36) && !p.fim; i++) tick(p);
    pinta();
    if (p.fim) (p.fim === 'venceu' ? som.vence : som.morre)();
    else if (p.blocos.length < blocos) som.quebra();
    else if (descia && p.bola.vy < 0) som.bate();
    if (p.fim) placar.textContent = p.fim === 'venceu' ? 'Você quebrou tudo!' : 'A bola caiu. Escolha a dificuldade para tentar de novo.';
    else quadro = requestAnimationFrame(anima);
  }

  menu.onclick = e => {
    const botao = e.target.closest('button');
    if (!botao) return;
    p = novaPartida(+botao.value);
    antes = performance.now();
    placar.textContent = 'Mexa com A e D, setas, mouse ou dedo.';
    canvas.focus();
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(anima);
  };

  const DIRECAO = {a: -1, arrowleft: -1, d: 1, arrowright: 1};
  canvas.onkeydown = canvas.onkeyup = e => {
    const d = DIRECAO[e.key.toLowerCase()];
    if (!d || !p) return;
    e.preventDefault();
    if (e.type === 'keydown') p.direcao = d;
    else if (p.direcao === d) p.direcao = 0;
  };
  canvas.onblur = () => p && (p.direcao = 0);
  canvas.onpointermove = e => p && moveRaquete(p, e.offsetX / canvas.clientWidth * LARGURA - RAQUETE.largura / 2);
}
