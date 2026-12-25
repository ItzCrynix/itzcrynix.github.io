const CELULAS = 2048; // mesmo tamanho de fita do interpretador em C
const LIMITE = 2e7; // sem isso, um laço infinito travaria a página

export function brainfuck(fonte, entrada = '') {
  const par = [], abertos = [], fita = new Uint8Array(CELULAS);
  for (let i = 0; i < fonte.length; i++) {
    if (fonte[i] === '[') abertos.push(i);
    if (fonte[i] === ']') {
      if (!abertos.length) throw Error('sobrou um ]');
      const inicio = abertos.pop();
      par[inicio] = i;
      par[i] = inicio;
    }
  }
  if (abertos.length) throw Error('faltou fechar um [');

  let saida = '', p = 0, lidos = 0;
  for (let i = 0, passos = 0; i < fonte.length; i++) {
    if (++passos > LIMITE) throw Error('o programa passou de 20 milhões de passos');
    switch (fonte[i]) {
      case '>': if (++p === CELULAS) throw Error('passou do fim da fita'); break;
      case '<': if (--p < 0) throw Error('passou do começo da fita'); break;
      case '+': fita[p]++; break;
      case '-': fita[p]--; break;
      case '.': saida += String.fromCharCode(fita[p]); break;
      case ',': fita[p] = entrada.charCodeAt(lidos++) || 0; break;
      case '[': if (!fita[p]) i = par[i]; break;
      case ']': if (fita[p]) i = par[i]; break;
    }
  }
  return saida;
}
