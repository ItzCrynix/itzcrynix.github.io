import {pintaTela} from './sprites.js';

// Papel de parede: o labirinto do nível, com fagulhas que andam pelos corredores e iluminam as paredes.
const LARGURA = 40, ALTURA = 27; // em células de 8px, sem as 3 linhas do placar
const FAGULHAS = 5, PASSO = 2; // pixels por quadro

// Segue em frente ou vira ao acaso; só dá meia-volta em beco sem saída.
export function proximaCelula(livre, de, veio) {
  const saidas = [de - LARGURA, de + LARGURA, de - 1, de + 1].filter(c => livre.has(c) && c !== veio);
  return saidas.length ? saidas[Math.floor(Math.random() * saidas.length)] : veio;
}
export function corredores(tela) {
  const livre = new Set([...Array(LARGURA * ALTURA).keys()].filter(i => tela[i] % 128 === 0));
  for (const c of livre) if (proximaCelula(livre, c) === undefined) livre.delete(c); // o nível 4 tem uma célula fechada
  return livre;
}

export function montaFundo(canvas) {
  const [labirinto, luz] = [0, 1].map(() => Object.assign(document.createElement('canvas'), {width: canvas.width, height: canvas.height}).getContext('2d'));
  const ctx = canvas.getContext('2d');
  let livre, fagulhas = [];

  function pinta() {
    ctx.globalAlpha = .35;
    ctx.fillStyle = '#000';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(labirinto.canvas, 0, 0);
    ctx.globalAlpha = 1;
    luz.globalCompositeOperation = 'source-over';
    luz.clearRect(0, 0, canvas.width, canvas.height);
    const pontos = fagulhas.map(f => [f.de, f.para].map(c => [c % LARGURA * 8 + 4, (c / LARGURA | 0) * 8 + 4]))
      .map(([a, b], i) => a.map((v, eixo) => v + (b[eixo] - v) * fagulhas[i].andou / 8));
    for (const [x, y] of pontos) {
      const raio = 40 + Math.random() * 6; // tremula como tocha
      const brilho = luz.createRadialGradient(x, y, 0, x, y, raio);
      brilho.addColorStop(0, '#000c');
      brilho.addColorStop(1, '#0000');
      luz.fillStyle = brilho;
      luz.fillRect(x - raio, y - raio, raio * 2, raio * 2);
    }
    luz.globalCompositeOperation = 'source-in'; // a luz só aparece onde há labirinto
    luz.drawImage(labirinto.canvas, 0, 0);
    ctx.drawImage(luz.canvas, 0, 0);
    for (const [x, y] of pontos) {
      ctx.fillStyle = '#d99a1c';
      ctx.fillRect(x - 2, y - 1, 4, 2);
      ctx.fillRect(x - 1, y - 2, 2, 4);
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => {
    if (document.hidden || !canvas.offsetWidth) return; // aba escondida ou tema sem labirinto
    for (const f of fagulhas) {
      f.andou += PASSO;
      if (f.andou < 8) continue;
      Object.assign(f, {de: f.para, para: proximaCelula(livre, f.para, f.de), andou: 0});
    }
    pinta();
  }, 80);

  return (tela, cor) => {
    const paredes = tela.map(v => v % 128 < 13 ? v : 0); // abaixo de 13 é parede
    pintaTela(labirinto, paredes, cor);
    livre = corredores(paredes);
    const celulas = [...livre];
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) fagulhas = Array.from({length: FAGULHAS}, (_, i) => {
      const de = celulas[Math.floor((i + Math.random()) / FAGULHAS * celulas.length)]; // espalhadas de cima a baixo
      return {de, para: proximaCelula(livre, de), andou: 0};
    });
    pinta();
  };
}
