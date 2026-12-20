# desempenho

a referência é um macbook air 2017 (intel hd 6000) em 1440×900. a meta é 60 fps no modo automático.

## o que deixa leve

| técnica | onde | por quê |
|---|---|---|
| uma textura com todos os PNGs | `assets.ts` | o mapa inteiro usa um material só |
| luz gravada na malha | `mesher.ts`, `blockMaterial.ts` | por pixel sobra uma leitura de textura, uma de sombra e a conta da neblina |
| faces escondidas fora da malha | `hiddenFaces.ts` | tira o que está tampado por outra peça ou enterrado |
| faces que ninguém alcança | `facesAway` em `mapMesh.ts` | tira o lado de fora dos muros. elas só entram no cálculo da sombra |
| vértices repetidos unidos | `mesher.ts` | menos memória e menos conta |
| mapa em pedaços de 14 m | `mapMesh.ts` | some o que está atrás da câmera, e o perto é desenhado primeiro |
| sombra calculada uma vez | `sun.ts` | não custa geometria nenhuma durante o jogo |
| céu em imagem | `backdrop.ts` | seis imagens no lugar de centenas de triângulos |
| terreno de fora em pedaços grandes | `mapMesh.ts` | sem sombra, e quase sempre tampado pelo muro |
| caixa e barril com desenho na textura | `crate.ts`, `barrel.ts` | moldura e aros eram geometria |
| pedaços além da neblina somem | `cullByDistance` em `stage.ts` | é o que a distância de visão economiza |
| boneco com ossos no shader | `avatarRig.ts`, `blockMaterial.ts` | um desenho por jogador, em vez de um por parte do corpo |
| nada é desenhado na tela inicial nem na pausa sozinho | `app.ts` | o menu usa imagem pronta. numa sala, a pausa continua desenhando |
| rede baixa só quando alguém abre uma sala | `app.ts` | uns 26 kb a menos pra quem joga sozinho |
| telão só toca de perto | `app.ts` | cada quadro de vídeo custa um envio pra placa |

## opções do jogador

- gráficos: baixo usa textura de 16 px, sombra dura e neblina perto. médio usa textura de 64 px e sombra macia. alto e ultra aumentam sombra e nitidez, e o ultra desenha maior que a tela. os números estão em `quality.ts`.

- resolução automática: começa igual à janela e baixa de 10 em 10% se passar dois segundos abaixo de uns 52 fps. volta ao máximo quando a janela muda de tamanho.
- sem vsync: o jogo desenha mais quadros do que o monitor mostra, o que diminui o atraso do mouse. o navegador ainda controla a hora de exibir, então não é igual a desligar o vsync num jogo instalado. gasta mais bateria e esquenta mais.
- distância de visão: de 25 m até o mapa inteiro. a neblina fecha no limite. é a opção que mais ajuda quando o gargalo são os triângulos.
- suavizar bordas: vem desligado. é a opção mais cara em placa integrada.

## medidas

triângulos desenhados nas vistas mais cheias, com os mapas do tamanho atual:

| mapa | distância máxima | distância curta |
|---|---|---|
| vila | 53 mil | 19 mil (25 m) |
| deserto | 44 mil | 25 mil (40 m) |
| rampas | 17 mil | 6 mil (60 m) |

os mapas novos ficam entre 12 mil e 38 mil nas vistas das capas.

as ovelhas e bodes têm até uns 1.100 triângulos (teto de 1.200, conferido em `tests/sheep.test.ts`). oito ovelhas na tela somam uns 9 mil, e a arma de cada um mais uns 200. cada jogador custa quatro desenhos: corpo, arma, sombra e nome. buracos de bala, rastros e pedacinhos têm quantidade fixa em `effects.ts` e somam três desenhos. os seis peixes custam um desenho cada, com menos de 900 triângulos.

ainda falta medir o fps numa placa de vídeo de verdade. se você testar, anota aqui o que o F3 mostrar, com pc, navegador e resolução.

## pra não estragar

- peça com textura da lista `BLOCK_TEXTURES` não aumenta as chamadas de desenho. material novo aumenta.
- detalhe menor que 4 cm não aparece. prefira desenhar no PNG.
- `FILLED` em `hiddenFaces.ts` é só pra bloco cheio. peça com fresta ali dentro abre buraco nos vizinhos.
- mudou `hiddenFaces.ts`? compare a imagem com e sem ele de vários ângulos.
- tudo que quebra fica numa malha só. cada peça é montada uma vez, e quando algo quebra `arenaMeshes.ts` só junta as que sobraram (menos de 1 ms). explosão e fumaça usam cubos em quantidade fixa (`blasts.ts`).
- objeto que se move, como jogador ou arma, fica fora da malha do mapa.
