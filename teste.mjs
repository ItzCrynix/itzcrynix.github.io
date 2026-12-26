import assert from 'node:assert/strict';
import {brainfuck} from './js/brainfuck.js';
import {novoJogo, tecla} from './js/cem-chance.js';
import {novaPartida, tick} from './js/block-destroyer.js';
import * as plantador from './js/plantador.js';
import * as invasores from './js/space-invaders.js';

// brainfuck
assert.equal(brainfuck('++++++[>++++++++<-]>.+.+.'), '012');
assert.equal(brainfuck(',.,.', 'oi'), 'oi');
assert.equal(brainfuck('[[.]]-.'), 'ÿ'); // pula laço aninhado e dá a volta em 0
assert.throws(() => brainfuck('['), /faltou/);
assert.throws(() => brainfuck(']'), /sobrou/);
assert.throws(() => brainfuck('<'), /começo/);
assert.throws(() => brainfuck('+[]'), /milhões/);

// 100 Chance
{
  const j = novoJogo();
  tecla(j, '0');
  tecla(j, 'a'); // parede: não sai do lugar, mas gasta passo
  tecla(j, 'a');
  tecla(j, 'a');
  assert.equal(j.passos, 97);
  assert.equal(j.pontos, 50000 - 3 * 25);
  while (j.tela === 'lab') tecla(j, 'a');
  assert.equal(j.tela, 'deathScreen');
  tecla(j, '0');
  assert.deepEqual([j.tela, j.pos, j.passos], ['lab', 82, 100]);

  j.tela = 'market2';
  j.grana = 50;
  tecla(j, '3'); // dinamite custa 80
  tecla(j, '4');
  tecla(j, '4'); // não vende duas vezes
  tecla(j, 'w');
  assert.deepEqual([j.grana, j.itens, j.maxPassos], [10, [false, false, false, true], 125]);
}

// Dá para zerar: busca em largura até cada alavanca, uma vida por vez, só com teclas de verdade.
function caminho(j, alvo) {
  const de = new Map([[j.pos, '']]), fila = [j.pos];
  for (const p of fila) for (const [k, d] of [['w', -40], ['s', 40], ['a', -1], ['d', 1]]) {
    const q = p + d, c = j.mapa[q] % 128;
    if (alvo(c)) return de.get(p) + k;
    if (de.has(q) || c !== 0 && c !== 36 && c !== 127) continue;
    de.set(q, de.get(p) + k);
    fila.push(q);
  }
}
function zera(comDinamite) {
  const j = novoJogo();
  tecla(j, '0');
  j.itens[2] = comDinamite;
  for (let vidas = 0; !j.tela.startsWith('end'); vidas++) {
    assert.ok(vidas < 200, `preso no nível ${j.nivel}`);
    const teclas = caminho(j, c => c === 25 || c === 15) ?? caminho(j, c => c === 26);
    assert.ok(teclas, `sem saída no nível ${j.nivel}`);
    for (const k of teclas) if (j.tela === 'lab') tecla(j, k);
    if (j.tela === 'deathScreen') tecla(j, '0');
  }
  return j;
}
assert.equal(zera(false).tela, 'end1');
assert.equal(zera(true).tela, 'end2');

// Block Destroyer: raquete parada no canto perde, raquete que segue a bola vence
for (const dificuldade of [0, 1, 2]) {
  const joga = segue => {
    const p = novaPartida(dificuldade);
    for (let i = 0; !p.fim; i++) {
      assert.ok(i < 5e6, 'partida sem fim');
      p.x = segue ? p.bola.x - 96 : p.bola.x > 320 ? 0 : 448;
      tick(p);
    }
    return p.fim;
  };
  assert.equal(joga(true), 'venceu');
  assert.equal(joga(false), 'perdeu');
}

// Space Invaders
{
  const p = invasores.novaFase();
  assert.equal(p.aliens.length, 24);
  while (p.aliens.length === 24) invasores.tick(p, 0, true);
  assert.deepEqual([p.pontos, p.velocidade, p.tiro], [100, 340, null]);

  // persegue a coluna mais baixa: limpa as duas fases (vidas de sobra, porque o robô não desvia)
  for (const nivel of [1, 2]) {
    const f = invasores.novaFase(nivel, 99);
    for (let i = 0; !f.fim; i++) {
      assert.ok(i < 1e5, 'fase sem fim');
      const alvo = f.aliens.at(-1)?.x ?? f.x;
      invasores.tick(f, Math.sign(alvo - f.x), true);
    }
    assert.deepEqual([f.fim, f.pontos], ['passou', 2400]);
  }

  // sem atirar, perde: pelas bombas ou porque os aliens chegam
  for (const vidas of [1, 1e4]) {
    const f = invasores.novaFase(1, vidas);
    while (!f.fim) invasores.tick(f, 0, false);
    assert.equal(f.fim, 'perdeu');
    assert.equal(f.vidas === 0, vidas === 1);
  }
}

// O Plantador de Árvores: um robô que varre o campo plantando zera as seis fases
{
  let p = plantador.novaFase();
  const joga = k => p = plantador.tecla(p, k);
  joga(' ');
  joga(' '); // não planta duas vezes no mesmo lugar
  assert.equal(p.arvores.size, 1);
  joga('w'); // parede: o herói não sai do campo
  assert.deepEqual(p.heroi, {x: 0, y: 0});
  for (let i = 0; !p.venceu; i++) {
    assert.ok(i < 1e6, `preso na fase ${p.fase}`);
    assert.equal(p.ogros.length, p.fase < 3 ? 1 : 2);
    joga(' ');
    const {x, y} = p.heroi, volta = Math.floor(i / 182) % 2;
    joga(y % 2 ? (x ? 'a' : volta ? 'w' : 's') : x < 13 ? 'd' : volta ? 'w' : 's');
  }
  assert.deepEqual([p.fase, p.arvores.size], [6, 140]);
  joga('r');
  assert.deepEqual([p.fase, p.recorde], [1, 140]);
}

console.log('tudo certo');
