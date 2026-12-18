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
| Mapa em pedaços de 14 m | `mapMesh.ts` | Some o que está atrás da câmera, e o perto é desenhado primeiro |
| Sombra calculada uma vez | `sun.ts` | Custo zero de geometria durante o jogo |
| Céu em imagem | `backdrop.ts` | Seis imagens no lugar de centenas de triângulos |
| Terreno de fora em pedaços grandes | `mapMesh.ts` | Sem sombra, e quase sempre tampado pelo muro |
| Caixa e barril com desenho na textura | `crate.ts`, `barrel.ts` | Moldura e aros eram geometria |
| Pedaços além da neblina somem | `cullByDistance` em `stage.ts` | É o que a distância de visão economiza |
| Boneco com ossos no shader | `avatarRig.ts`, `blockMaterial.ts` | Um desenho por jogador, em vez de um por parte do corpo |
| Nada é desenhado na tela inicial nem na pausa sozinho | `app.ts` | O menu usa imagem pronta. Numa sala, a pausa continua desenhando |
| Rede baixa só quando alguém abre uma sala | `app.ts` | Uns 26 KB a menos pra quem joga sozinho |
| Telão só toca de perto | `app.ts` | Cada quadro de vídeo custa um envio pra placa |

## Opções do jogador

- **Gráficos:** baixo usa textura de 16 px, sombra dura e neblina perto. Médio usa textura de 64 px e sombra macia. Alto e ultra aumentam sombra e nitidez, e o ultra desenha maior que a tela. Os números estão em `quality.ts`.

- **Resolução automática:** começa igual à janela e baixa de 10 em 10% se passar dois segundos abaixo de uns 52 fps. Volta ao máximo quando a janela muda de tamanho.
- **Sem vsync:** o jogo desenha mais quadros do que o monitor mostra, o que diminui o atraso do mouse. O navegador ainda controla a hora de exibir, então não é igual a desligar o vsync num jogo instalado. Gasta mais bateria e esquenta mais.
- **Distância de visão:** de 25 m até o mapa inteiro. A neblina fecha no limite. É a opção que mais ajuda quando o gargalo são os triângulos.
- **Suavizar bordas:** vem desligado. É a opção mais cara em placa integrada.

## Medidas

Triângulos desenhados nas vistas mais cheias, com os mapas do tamanho atual:

| Mapa | Distância máxima | Distância curta |
|---|---|---|
| vila | 53 mil | 19 mil (25 m) |
| deserto | 44 mil | 25 mil (40 m) |
| rampas | 17 mil | 6 mil (60 m) |

Os mapas novos ficam entre 12 mil e 38 mil nas vistas das capas.

As ovelhas e bodes têm até uns 1.100 triângulos (teto de 1.200, conferido em `tests/sheep.test.ts`). Oito ovelhas na tela somam uns 9 mil, e a arma de cada um mais uns 200. Cada jogador custa quatro desenhos: corpo, arma, sombra e nome. Buracos de bala, rastros e pedacinhos têm quantidade fixa em `effects.ts` e somam três desenhos. Os seis peixes custam um desenho cada, com menos de 900 triângulos.

Falta medir fps em placa de vídeo de verdade. Anote aqui o que o F3 mostrar, com PC, navegador e resolução.

## Regras pra não estragar

- Peça com textura da lista `BLOCK_TEXTURES` não aumenta as chamadas de desenho. Material novo aumenta.
- Detalhe menor que 4 cm não aparece. Prefira desenhar no PNG.
- `FILLED` em `hiddenFaces.ts` é só pra bloco cheio. Peça com fresta ali dentro abre buraco nos vizinhos.
- Mudou `hiddenFaces.ts`? Compare a imagem com e sem ele de vários ângulos.
- Tudo que quebra fica numa malha só. Cada peça é montada uma vez, e quando algo quebra `arenaMeshes.ts` só junta as que sobraram (menos de 1 ms). Explosão e fumaça usam cubos em quantidade fixa (`blasts.ts`).
- Objeto que se move, como jogador ou arma, fica fora da malha do mapa.
