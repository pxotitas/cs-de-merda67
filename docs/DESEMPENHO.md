# Desempenho

Referência: MacBook Air 2017 (Intel HD 6000) em 1440×900. Meta: 60 fps no modo automático.

## O que deixa leve

| Técnica | Onde | Por quê |
|---|---|---|
| Uma textura com todos os PNGs | `assets.ts` | O mapa inteiro usa um material só |
| Luz gravada na malha | `mesher.ts`, `blockMaterial.ts` | Por pixel sobra uma leitura de textura e uma de sombra |
| Faces escondidas fora da malha | `hiddenFaces.ts` | Tira o que está tampado por outra peça ou enterrado |
| Faces que ninguém alcança | `facesAway` em `mapMesh.ts` | Tira o lado de fora dos muros. Elas só entram no cálculo da sombra |
| Vértices repetidos unidos | `mesher.ts` | Menos memória e menos conta |
| Mapa em pedaços de 12 m | `mapMesh.ts` | Some o que está atrás da câmera, e o perto é desenhado primeiro |
| Sombra calculada uma vez | `sun.ts` | Custo zero de geometria durante o jogo |
| Céu e morros em imagem | `backdrop.ts` | Seis imagens no lugar de centenas de triângulos |
| Árvores de fora em PNG | `treeSprites.ts` | Dois triângulos cada |
| Caixa e barril com desenho na textura | `crate.ts`, `barrel.ts` | Moldura e aros eram geometria |
| Nada é desenhado com o menu aberto | `app.ts` | O menu usa imagem pronta, e a pausa congela o quadro |
| Telão só toca de perto | `app.ts` | Cada quadro de vídeo custa um envio pra placa |

## Opções do jogador

- **Resolução automática:** começa igual à janela e baixa de 10 em 10% se passar dois segundos abaixo de uns 52 fps. Volta ao máximo quando a janela muda de tamanho.
- **Sem vsync:** o jogo desenha mais quadros do que o monitor mostra, o que diminui o atraso do mouse. O navegador ainda controla a hora de exibir, então não é igual a desligar o vsync num jogo instalado. Gasta mais bateria e esquenta mais.
- **Suavizar bordas:** vem desligado. É a opção mais cara em placa integrada.

## Medidas

Triângulos desenhados olhando do spawn:

| Mapa | Antes | Depois |
|---|---|---|
| vila | 72 mil | 26 mil |
| deserto | 65 mil | 18 mil |
| rampas | 16 mil | 9 mil |

Falta medir fps em placa de vídeo de verdade. Anote aqui o que o F3 mostrar, com PC, navegador e resolução.

## Regras pra não estragar

- Peça com textura da lista `BLOCK_TEXTURES` não aumenta as chamadas de desenho. Material novo aumenta.
- Detalhe menor que 4 cm não aparece. Prefira desenhar no PNG.
- `FILLED` em `hiddenFaces.ts` é só pra bloco cheio. Peça com fresta ali dentro abre buraco nos vizinhos.
- Mudou `hiddenFaces.ts`? Compare a imagem com e sem ele de vários ângulos.
- Objeto que se move, como jogador ou arma, fica fora da malha do mapa.
