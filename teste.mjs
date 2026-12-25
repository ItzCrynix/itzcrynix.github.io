import assert from 'node:assert/strict';
import {brainfuck} from './js/brainfuck.js';

// brainfuck
assert.equal(brainfuck('++++++[>++++++++<-]>.+.+.'), '012');
assert.equal(brainfuck(',.,.', 'oi'), 'oi');
assert.equal(brainfuck('[[.]]-.'), 'ÿ'); // pula laço aninhado e dá a volta em 0
assert.throws(() => brainfuck('['), /faltou/);
assert.throws(() => brainfuck(']'), /sobrou/);
assert.throws(() => brainfuck('<'), /começo/);
assert.throws(() => brainfuck('+[]'), /milhões/);

console.log('tudo certo');
