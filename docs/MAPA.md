# mapa, peças e texturas

## antes de tudo

- 1 unidade = 1 metro. o jogador tem 1,8 m de altura e 0,6 m de largura.
- `at: [x, y, z]` é o centro da base da peça.
- norte é -Z. uma peça com `turn: 0` tem a frente (ou a subida) pro norte.
- `turn` gira 90° no sentido anti-horário, visto de cima: 0 norte, 1 oeste, 2 sul, 3 leste.
- aperte F3 no jogo pra ver a posição dos seus pés.

## os mapas

| mapa | arquivo | ideia |
|---|---|---|
| egito | `egito.ts`, `pyramid.ts` | pirâmide oca com tumba dentro e escada até o topo, templo com laje, esfinge de carneiro, oásis e vilarejo |
| gm_construção | `construcao.ts` | gramado aberto, prédio vazio de dois andares, sala escura, torre, túnel e laguinho. três imagens passeiam e correm atrás de quem enxergam. inspirado na ideia do gm_construct, com desenho nosso |
| vila | `src/map/vila.ts` | praça murada com fazenda, feira, igreja, moinho e cemitério |
| deserto | `src/map/deserto.ts` | três caminhos, pátio de contêineres, ruínas e bazar |
| rampas | `src/map/rampas.ts` | ilhas no céu, com percurso de surf e de bhop até a arena |
| favela | `favela.ts` | laje, beco, boteco e fio. dá pra ir de telhado em telhado |
| castelo | `castelo.ts` | duas muralhas com passarela e um campo no meio |
| cidade | `cidade.ts` | rua com carros entre prédios de dois andares |
| navio | `navio.ts` | convés suspenso, contêineres e grade com buracos |
| praia | `praia.ts` | aberto, cortado por um píer |
| neve | `neve.ts` | cabanas e lago congelado |
| cemitério | `cemiterio.ts` | neblina baixa e cobertura rala |
| biblioteca | `biblioteca.ts` | fechado. corredores de estante e galeria |
| estádio | `estadio.ts` | campo aberto com arquibancada |
| labirinto | `labirinto.ts` | cerca viva gerada com semente fixa |
| telhados | `telhados.ts` | prédios ligados por tábuas, sobre o vazio |
| torres | `torres.ts` | pilares no vazio, feito pra rojão e mola |
| pátio da vizinhança | `vizinhanca.ts` | dois pátios de casas coladas, varal, tanque e poço. desenho nosso, sem nada de programa nenhum |

a ordem do menu é a de `MAPS`, em `src/map/index.ts`. os mais legais vêm antes, e o primeiro da lista é o que abre selecionado.

tema: peça, comida e enfeite combinam com o lugar. orelhão, boteco, caixa d'água, coxinha e guaraná ficam na favela.

você edita só a metade azul (z positivo). `bothHalves` gera a vermelha girando tudo 180° e troca azul por vermelho. o que fica exatamente no meio vai em `center`.

```ts
{ kind: 'crate', at: [3.7, 0, 13.4], size: 1.2 },
{ kind: 'stairs', at: [-14, 0, 15.5], size: [3, 2.05, 3], material: 'stone_bricks' },
```

### criar um mapa novo

os mapas menores usam `plan`, de `src/map/build.ts`, que já faz o muro, o telão, os spawns e os lugares de quadro.

1. copie o mais parecido, como `cidade.ts`, e troque `id`, `name` e `about`.
2. `half` é metade da largura e do comprimento. ninguém passa disso.
3. `ground: null` faz um mapa suspenso. ponha também um `posters` com paredes que sirvam.
4. `indoor: true` em lugar fechado, pra noite não apagar a luz. use `boost` no ar pra clarear.
5. escolha duas ou três comidas do tema, de `MEALS` e `BITES` em `src/sim/snacks.ts`.
6. registre em `src/map/index.ts` e salve em `public/maps` a arte do menu (`<id>.webp`, 1280×720) e a miniatura (`<id>-mini.webp`, 320×180).

### crescer um mapa

dez mapas têm um bairro novo de cada lado: `outskirts`, em `src/map/lots/`, enche duas faixas com quarteirões de 11 m. cada quarteirão (`Lot`) é uma função que recebe o centro e devolve as peças, e tem que deixar 1 m de rua em volta. os temas ficam em `urban.ts`, `country.ts`, `shore.ts` e `library.ts`. mudou o tamanho? refaça também os cantos de renascer.

medidas úteis:

| o quê | limite |
|---|---|
| degrau que sobe andando | 0,55 m |
| altura do pulo | cerca de 1,2 m |
| altura do pulo agachado | cerca de 1,7 m |
| distância do pulo correndo, no plano | cerca de 3,3 m |
| inclinação que vira surf (altura / comprimento) | mais de 1,05 |
| vão pra passar em pé | 1,8 m |
| vão pra passar agachado | 1,3 m |
| corredor confortável | 2 m ou mais |

casas prontas, com telhado, janelas e móveis, saem de `house` e `twoStoryHouse`, em `src/map/buildings.ts`.

`npm test` confere spawns, barreira, quadros, caminhos e esconderijos, se dá pra ir a pé de um spawn até o outro, se toda comida é alcançável, e faz um robô descer o mapa rampas surfando e no bhop.

## música

todo mapa tem a sua em `public/music/<id>.mp3`, em volta, com uns 60 a 150 segundos. a receita fica em `scripts/build_music.py`, que corta e iguala o volume, e o autor vai em `docs/CREDITOS.md`. só serve música de licença livre.

## quadros e telão

a cada carregamento, 12 lugares de `posterSpots` são sorteados pras imagens de `public/posters`. pra adicionar uma imagem, salve um JPG quadrado de 384 px ali e coloque o nome em `POSTERS`, em `src/render/materials.ts`, e o nome bonito, que aparece quando ela pega alguém, em `src/render/pictureNames.ts`. o sorteio é de `src/map/posters.ts`, igual no host e em quem desenha, porque em mapa com `haunted: true` (hoje só o gm_construção) atirar num quadro solta a imagem como nextbot (`src/combat/nextbot.ts`).

o telão toca `public/video/baldi.mp4`, sem som e só durante o jogo.

## peças

- construção: `awning`, `block`, `bridge` (ponte de tábuas), `column`, `corner` (quina da casa), `deck` (píer), `floor`, `island`, `opening` (arco, porta ou janela), `ramp` (surf), `ring` (cinta ou mureta em volta da laje), `roof`, `stairs` (com `smooth` vira rampa), `tower`, `wall` (parede com rodapé)
- natureza: `bush`, `hedge`, `hill`, `palm`, `plants`, `rock`, `tree`
- móveis e objetos: `barrel`, `bed`, `bench`, `cart`, `container`, `crate`, `fence`, `fountain`, `lamp`, `picture`, `pot`, `rug`, `sandbags`, `shelf`, `stall`, `table`, `tank`, `tomb`, `car`, `flag`, `cannon`, `coffin`, `goal`, `parasol`, `snowman`, `well`, `windmill`
- da favela: `barTable`, `chair`, `dish`, `payphone`, `pole`, `waterTank`
- esconderijos: `hay` (entra agachado), `wardrobe` (a cortina não segura ninguém), `hedge` (dá pra sumir dentro)

o que quebra está em `src/map/breaks.ts`, com a vida e o material (que decide o barulho e a cor dos cacos): barril, caixote, vidro, vaso, cadeira, mesa, banco, boneco de neve, abóbora, presente e privada. essas peças ficam fora da malha do mapa e são desenhadas por `src/render/arenaMeshes.ts`.

caixa (`crate`) de até 1,25 m vira caixote sozinha em `src/map/fragile.ts`, menos a que segura outra coisa. mesa, banco e vaso que seguram alguma coisa ou comida em cima também ficam firmes (`steady`), senão ela sobraria no ar. janela de casa já vem com vidro, e o vidro nunca fica firme: a parede de cima é da casa e se aguenta sozinha, então qualquer tiro quebra.

poste, orelhão, lampião, guarda-sol, mastro, lápide, cone, barreira e boia não quebram com tiro: batida e explosão derrubam (`knock`, no mesmo arquivo). `tomba` cai em volta do pé e `voa` sai rolando. quem desenha a queda é `src/render/fallen.ts`.

pra uma peça nova servir de assento, põe a altura e o lugar do quadril dela em `SEATS`, em `src/map/sitting.ts`. a frente da peça sem giro é o norte.

### imagens que passeiam

um mapa com `patrol` (lista de x e z) solta as imagens de `ROAMER_PICTURES`. elas andam em linha reta entre pontos que se enxergam a menos de 30 m, então ponha um ponto em cada porta e em cada curva. `tests/roamers.test.ts` confere se nenhuma entra na parede. velocidade, vida e alcance da visão ficam no alto de `src/combat/roamers.ts`.

todo mapa novo precisa também de uns 8 a 14 cantos de renascer em `src/map/hideouts.ts`, espalhados e com chão. todo mapa novo precisa dos dois lugares de plantar e da base da bandeira em `src/map/sites.ts`. `tests/modes.test.ts` confere se eles estão livres.

moita, cerca viva, mato, tapete e caminho no chão não têm colisão.

**quem anda usa as caixas (`colliders`), e tiro, olhar e câmera usam o desenho (`build`).** `src/map/skin.ts` junta os triângulos do mapa e `src/sim/shell.ts` procura neles. então não precisa acertar a caixa pra bala: o que aparece segura, e o vão deixa passar. peça sem `colliders` não segura nada. parte que aparece mas não deve segurar (cortina, rede, folha) leva `soft: true`.

### modelos prontos e prédios

- `prop` põe qualquer modelo de `src/pieces/kit.json` no mapa, com colisão calculada: `{ kind: 'prop', model: 'sofa', at: [0, 0, 0] }`. pra trazer outro do Kenney, acrescente uma linha em `MODELS`, no `scripts/build_kit.py`, e rode o script.
- `building` é prédio de fundo com janelas.
- `awning` precisa de parede dos dois lados, ou de `legs: true`.
- construção nova usa `walls`, `corners`, `ring` e `roofOf`, de `src/map/buildings.ts`, em vez de empilhar `block`. eles já acertam quina, rodapé e beiral.
- muro e arco sem telhado levam `cap: true`, a pedra que fecha por cima.
- `bridge` deita 0,5 m em cada ponta: a beirada do apoio tem que ficar embaixo desse trecho. objeto em cima dela sobe `BRIDGE_LIFT`.
- duas peças nunca dividem a mesma face no mesmo lugar, senão a imagem pisca. afaste uma delas uns 3 cm.
- `tests/mapDetails.test.ts` reclama de peça flutuando, peça atravessando outra, coisa (até planta) tapando arco ou porta, fio sem poste e porta que dá pra parede.

### criar uma peça nova

1. copie um arquivo simples de `src/pieces/`, como `barrel.ts`.
2. escreva `colliders` (as caixas que seguram o jogador) e `build` (as formas visíveis), com origem no centro da base.
   tudo que aparece e não é planta tem que segurar o jogador: `solidity.test.ts` falha se a câmera conseguir entrar na peça.
3. registre em `src/pieces/index.ts`: no tipo `Piece` e na lista `KINDS`.
4. se ela for um bloco cheio e sem frestas, coloque em `FILLED`, em `src/render/hiddenFaces.ts`, pra esconder as faces que tampa.

use as formas de `geometry.ts`:

- `chamferBox`: caixa com quinas cortadas
- `lathe`: formas redondas com poucos lados
- `convex`: qualquer forma convexa a partir de pontos

o visual é pixel art, mas em formas variadas. se a peça nova parece só um cubo, corta umas quinas, inclina alguma coisa ou junta duas formas.

## pistas de kart

ficam em `src/kart/tracks/` e têm documento próprio: [KART.md](KART.md).

## texturas

PNG de 16×16 em `public/textures`, com bordas que se repetem sem emenda. pra adicionar:

1. salve o PNG com nome em `snake_case`.
2. coloque o nome em `src/render/materials.ts`: `BLOCK_TEXTURES` pra comum, `CUTOUT` pra transparente, `GLOWING` pra coisa que brilha.
3. se quiser três desenhos sorteados por bloco, salve também `nome_2` e `nome_3` e coloque o nome em `VARIED`. o total de camadas não pode passar de 256.
4. rode `python3 scripts/paint_textures.py` pra pintar a versão de 64 px, usada do gráfico médio pra cima.
5. registre a origem em `CREDITOS.md`.

## sons

MP3 em `public/sounds`, registrado em `src/audio/audio.ts` e nos créditos. MP3 porque toca em todos os navegadores.
