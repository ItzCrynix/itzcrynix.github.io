# CainanOS

Meu portfólio, em forma de sistema operacional. A regra: todo programa aqui é um projeto meu, e roda de verdade.

O papel de parede, os sprites e a caveira vêm do [100 Chance](https://github.com/ItzCrynix/100-chance-assembly-game), jogo em assembly para o processador do ICMC.

## Rodar

HTML, CSS e módulos JavaScript, sem build nem dependências:

```bash
python3 -m http.server
```

Esse servidor não pula trechos de áudio: arrastar a barra do player volta a música ao começo. No GitHub Pages funciona.

## Testar

```bash
node teste.mjs
```

## Organização

- `index.html`: as janelas e seus textos
- `estilo.css`: visual e temas
- `js/desktop.js`: janelas, temas, menu Iniciar e barra de tarefas
- `js/mascote.js`: sprites e animações da caveira
- `js/sprites.js`: glifos 8x8 e cores do processador do ICMC
- `js/telas.js`: telas do 100 Chance, extraídas do assembly
- `js/som.js`: efeitos sonoros sintetizados com Web Audio
- `js/fundo.js`: labirinto do papel de parede, distorcido por um shader WebGL
- `js/musica.js`: player de fundo; a lista de músicas fica no começo do arquivo
- `audio/`: a música e os efeitos do Space Invaders, feitos por mim
- os outros arquivos em `js/`: um por programa

A fonte VT323 usa a licença SIL OFL, incluída em `fontes/`. A NoitaPixel é do jogo Noita, © 2020 Nolla Games, copiada da [wiki da comunidade](https://noita.wiki.gg/wiki/Modding:_Useful_Tools).
