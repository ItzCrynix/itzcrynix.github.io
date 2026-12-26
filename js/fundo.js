import {pintaTela} from './sprites.js';
import {som} from './som.js';

// Papel de parede: o labirinto do nível, entortado por um shader. Clicar nele solta uma gota, que empurra as paredes em círculo.
const LARGURA = 320, ALTURA = 216; // do labirinto, sem as 3 linhas do placar
const GOTAS = 8, INTERVALO = 140; // ms entre gotas ao arrastar

export const paredes = tela => tela.map(v => v % 128 < 13 ? v : 0); // abaixo de 13 é parede

const VERTICE = `
attribute vec2 canto;
varying vec2 lugar;
void main() {
  lugar = vec2(canto.x + 1., 1. - canto.y) / 2.;
  gl_Position = vec4(canto, 0., 1.);
}`;
const FRAGMENTO = `
precision highp float;
varying vec2 lugar;
uniform sampler2D labirinto;
uniform float tempo, forca;
uniform vec3 gotas[${GOTAS}]; // x, y e idade em segundos
void main() {
  vec2 tamanho = vec2(${LARGURA}, ${ALTURA}), p = lugar * tamanho;
  vec2 desvio = 3.4 * vec2(
    sin(p.y * .045 + tempo * .8) + .6 * sin(p.y * .1 + p.x * .02 - tempo * 1.1),
    sin(p.x * .04 + tempo * .6) + .6 * sin(p.x * .085 - p.y * .03 + tempo));
  for (int i = 0; i < ${GOTAS}; i++) {
    vec2 raio = p - gotas[i].xy;
    float longe = length(raio), frente = longe - gotas[i].z * 95.;
    desvio += raio / max(longe, 1.) * sin(frente * .2) * exp(-frente * frente / 420. - gotas[i].z * 1.4) * 8.;
  }
  gl_FragColor = vec4(texture2D(labirinto, (p + desvio * forca) / tamanho).rgb * .42, 1.);
}`;

function preparaGL(gl) {
  const programa = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
    const shader = gl.createShader(tipo);
    gl.shaderSource(shader, fonte);
    gl.compileShader(shader);
    gl.attachShader(programa, shader);
  }
  gl.linkProgram(programa);
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // um triângulo que cobre tudo
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(programa, 'canto'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [nome, valor] of [['MIN_FILTER', 'NEAREST'], ['MAG_FILTER', 'NEAREST'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) {
    gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + nome], gl[valor]);
  }
  return nome => gl.getUniformLocation(programa, nome);
}

export function montaFundo(canvas, mesa) {
  const imagem = Object.assign(document.createElement('canvas'), {width: LARGURA, height: ALTURA}).getContext('2d');
  // sem placa de vídeo, o shader travaria o site: melhor um labirinto reto
  const gl = canvas.getContext('webgl', {antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true});
  let parado = !gl || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gotas = Array.from({length: GOTAS}, () => ({x: 0, y: 0, nasceu: -1e6}));
  let uniforme, proxima = 0, antes = 0, lentos = 0;

  function pinta(agora) {
    gl.uniform1f(uniforme('tempo'), agora / 1000);
    gl.uniform1f(uniforme('forca'), parado ? 0 : 1);
    gl.uniform3fv(uniforme('gotas'), gotas.flatMap(g => [g.x, g.y, Math.min((agora - g.nasceu) / 1000, 50)]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function mostra() {
    if (!gl) {
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = .42;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return ctx.drawImage(imagem.canvas, 0, 0, canvas.width, canvas.height);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagem.canvas);
    pinta(performance.now());
  }

  if (gl) {
    uniforme = preparaGL(gl);
    // o celular pode descartar o WebGL de uma aba em segundo plano
    canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => {
      uniforme = preparaGL(gl);
      mostra();
    });
  }

  if (!parado) {
    const anima = agora => {
      if (agora - antes < 30) return requestAnimationFrame(anima); // uns 30 quadros por segundo bastam
      const demora = agora - antes;
      lentos = demora > 150 && demora < 900 ? lentos + 1 : 0; // 1 por segundo é o navegador poupando uma janela de fundo
      parado = lentos > 4; // pesado demais para este aparelho: o labirinto fica reto
      antes = agora;
      pinta(agora);
      if (!parado) requestAnimationFrame(anima);
    };
    requestAnimationFrame(anima);

    const pinga = e => {
      const agora = performance.now();
      const escala = Math.max(canvas.clientWidth / LARGURA, canvas.clientHeight / ALTURA); // o object-fit: cover do CSS
      gotas[proxima++ % GOTAS] = {
        x: (e.clientX - canvas.clientWidth / 2) / escala + LARGURA / 2,
        y: (e.clientY - canvas.clientHeight / 2) / escala + ALTURA / 2,
        nasceu: agora,
      };
      som.gota();
      return agora;
    };
    let ultima = null; // null: ninguém está arrastando
    mesa.addEventListener('pointerdown', e => {
      if (e.target === mesa && !parado) ultima = pinga(e); // só no papel de parede
    });
    addEventListener('pointermove', e => {
      if (ultima !== null && performance.now() - ultima > INTERVALO) ultima = pinga(e);
    });
    for (const fim of ['pointerup', 'pointercancel']) addEventListener(fim, () => ultima = null);
  }

  return (tela, cor) => {
    pintaTela(imagem, paredes(tela), cor);
    mostra();
  };
}
