# Mapa, peças e texturas

## Orientação

- 1 unidade = 1 metro. O jogador tem 1,8 m de altura e 0,6 m de largura.
- `at: [x, y, z]` é o centro da **base** da peça.
- Norte é -Z. Uma peça com `turn: 0` tem a frente (ou a subida) pro norte.
- `turn` gira 90° no sentido anti-horário, visto de cima: 0 norte, 1 oeste, 2 sul, 3 leste.
- Aperte F3 no jogo pra ver a posição dos seus pés.

## Os mapas

| Mapa | Arquivo | Ideia |
|---|---|---|
| vila | `src/map/vila.ts` | Praça murada com fazenda, feira, igreja, moinho e cemitério |
| deserto | `src/map/deserto.ts` | Três caminhos, pátio de contêineres, ruínas e bazar |
| rampas | `src/map/rampas.ts` | Ilhas no céu, com percurso de surf e de bhop até a arena |
| favela | `favela.ts` | Laje, beco, boteco e fio. Dá pra ir de telhado em telhado |
| castelo | `castelo.ts` | Duas muralhas com passarela e um campo no meio |
| cidade | `cidade.ts` | Rua com carros entre prédios de dois andares |
| navio | `navio.ts` | Convés suspenso, contêineres e grade com buracos |
| praia | `praia.ts` | Aberto, cortado por um píer |
| neve | `neve.ts` | Cabanas e lago congelado |
| cemitério | `cemiterio.ts` | Neblina baixa e cobertura rala |
| biblioteca | `biblioteca.ts` | Fechado. Corredores de estante e galeria |
| estádio | `estadio.ts` | Campo aberto com arquibancada |
| labirinto | `labirinto.ts` | Cerca viva gerada com semente fixa |
| telhados | `telhados.ts` | Prédios ligados por tábuas, sobre o vazio |
| torres | `torres.ts` | Pilares no vazio, feito pra rojão e mola |

**Tema:** peça, comida e enfeite combinam com o lugar. Orelhão, boteco, caixa d'água, coxinha e guaraná ficam na favela.

Você edita só a metade azul (z positivo). `bothHalves` gera a vermelha girando tudo 180° e troca azul por vermelho. O que fica exatamente no meio vai em `center`.

```ts
{ kind: 'crate', at: [3.7, 0, 13.4], size: 1.2 },
{ kind: 'stairs', at: [-14, 0, 15.5], size: [3, 2.05, 3], material: 'stone_bricks' },
```

### Criar um mapa novo

Os mapas menores usam `plan`, de `src/map/build.ts`, que já faz o muro, o telão, os spawns e os lugares de quadro.

1. Copie o mais parecido, como `cidade.ts`, e troque `id`, `name` e `about`.
2. `half` é metade da largura e do comprimento. Ninguém passa disso.
3. `ground: null` faz um mapa suspenso. Ponha também um `posters` com paredes que sirvam.
4. `indoor: true` em lugar fechado, pra noite não apagar a luz. Use `boost` no ar pra clarear.
5. Escolha duas ou três comidas do tema, de `MEALS` e `BITES` em `src/sim/snacks.ts`.
6. Registre em `src/map/index.ts` e salve em `public/maps` a arte do menu (`<id>.webp`, 1280×720) e a miniatura (`<id>-mini.webp`, 320×180).

Medidas úteis:

| O quê | Limite |
|---|---|
| Degrau que sobe andando | 0,55 m |
| Altura do pulo | cerca de 1,2 m |
| Altura do pulo agachado | cerca de 1,7 m |
| Distância do pulo correndo, no plano | cerca de 3,3 m |
| Inclinação que vira surf (altura / comprimento) | mais de 1,05 |
| Vão pra passar em pé | 1,8 m |
| Vão pra passar agachado | 1,3 m |
| Corredor confortável | 2 m ou mais |

Casas prontas, com telhado, janelas e móveis, saem de `house` e `twoStoryHouse`, em `src/map/buildings.ts`.

`npm test` confere spawns, barreira, quadros, caminhos e esconderijos, se dá pra ir a pé de um spawn até o outro, se toda comida é alcançável, e faz um robô descer o mapa rampas surfando e no bhop.

## Quadros e telão

A cada carregamento, 10 lugares de `posterSpots` são sorteados pras imagens de `public/posters`. Pra adicionar uma imagem, salve um JPG quadrado de 384 px ali e coloque o nome em `POSTERS`, em `src/render/materials.ts`.

O telão toca `public/video/baldi.mp4`, sem som e só durante o jogo.

## Peças

- **Construção:** `awning`, `block`, `bridge` (ponte de tábuas), `column`, `corner` (quina da casa), `deck` (píer), `floor`, `island`, `opening` (arco, porta ou janela), `ramp` (surf), `ring` (cinta ou mureta em volta da laje), `roof`, `stairs` (com `smooth` vira rampa), `tower`, `wall` (parede com rodapé)
- **Natureza:** `bush`, `hedge`, `hill`, `palm`, `plants`, `rock`, `tree`
- **Móveis e objetos:** `barrel`, `bed`, `bench`, `cart`, `container`, `crate`, `fence`, `fountain`, `lamp`, `picture`, `pot`, `rug`, `sandbags`, `shelf`, `stall`, `table`, `tank`, `tomb`, `car`, `flag`, `cannon`, `coffin`, `goal`, `parasol`, `snowman`, `well`, `windmill`
- **Da favela:** `barTable`, `chair`, `dish`, `payphone`, `pole`, `waterTank`
- **Esconderijos:** `hay` (entra agachado), `wardrobe` (a cortina não segura ninguém), `hedge` (dá pra sumir dentro)

O que quebra está em `src/map/breaks.ts`, com a vida e o material (que decide o barulho e a cor dos cacos): barril, caixote, vidro, vaso, cadeira, mesa, banco, boneco de neve, abóbora, presente e privada. Essas peças ficam fora da malha do mapa e são desenhadas por `src/render/arenaMeshes.ts`.

Caixa (`crate`) de até 1,25 m vira caixote sozinha em `src/map/fragile.ts`, menos a que segura outra coisa. Mesa, banco e vaso que seguram alguma coisa ou comida em cima também ficam firmes (`steady`), senão ela sobraria no ar. Janela de casa já vem com vidro.

Todo mapa novo precisa dos dois lugares de plantar e da base da bandeira em `src/map/sites.ts`. `tests/modes.test.ts` confere se eles estão livres.

Moita, cerca viva, mato, tapete e caminho no chão não têm colisão.

**Quem anda usa as caixas (`colliders`), e tiro, olhar e câmera usam o desenho (`build`).** `src/map/skin.ts` junta os triângulos do mapa e `src/sim/shell.ts` procura neles. Então não precisa acertar a caixa pra bala: o que aparece segura, e o vão deixa passar. Peça sem `colliders` não segura nada. Parte que aparece mas não deve segurar (cortina, rede, folha) leva `soft: true`.

### Modelos prontos e prédios

- `prop` põe qualquer modelo de `src/pieces/kit.json` no mapa, com colisão calculada: `{ kind: 'prop', model: 'sofa', at: [0, 0, 0] }`. Pra trazer outro do Kenney, acrescente uma linha em `MODELS`, no `scripts/build_kit.py`, e rode o script.
- `building` é prédio de fundo com janelas.
- `awning` precisa de parede dos dois lados, ou de `legs: true`.
- Construção nova usa `walls`, `corners`, `ring` e `roofOf`, de `src/map/buildings.ts`, em vez de empilhar `block`. Eles já acertam quina, rodapé e beiral.
- Muro e arco sem telhado levam `cap: true`, a pedra que fecha por cima.
- `bridge` deita 0,5 m em cada ponta: a beirada do apoio tem que ficar embaixo desse trecho. Objeto em cima dela sobe `BRIDGE_LIFT`.
- Duas peças nunca dividem a mesma face no mesmo lugar, senão a imagem pisca. Afaste uma delas uns 3 cm.
- `tests/mapDetails.test.ts` reclama de peça flutuando, peça atravessando outra, coisa (até planta) tapando arco ou porta, fio sem poste e porta que dá pra parede.

### Criar uma peça nova

1. Copie um arquivo simples de `src/pieces/`, como `barrel.ts`.
2. Escreva `colliders` (as caixas que seguram o jogador) e `build` (as formas visíveis), com origem no centro da base.
   Tudo que aparece e não é planta tem que segurar o jogador: `solidity.test.ts` falha se a câmera conseguir entrar na peça.
3. Registre em `src/pieces/index.ts`: no tipo `Piece` e na lista `KINDS`.
4. Se ela for um bloco cheio e sem frestas, coloque em `FILLED`, em `src/render/hiddenFaces.ts`, pra esconder as faces que tampa.

Use as formas de `geometry.ts`:

- `chamferBox`: caixa com quinas cortadas
- `lathe`: formas redondas com poucos lados
- `convex`: qualquer forma convexa a partir de pontos

A ideia do visual é pixel art em formas variadas. Se a peça nova parece só um cubo, corte quinas, incline algo ou junte duas formas.

## Texturas

PNG de 16×16 em `public/textures`, com bordas que se repetem sem emenda. Pra adicionar:

1. Salve o PNG com nome em `snake_case`.
2. Coloque o nome em `src/render/materials.ts`: `BLOCK_TEXTURES` pra comum, `CUTOUT` pra transparente, `GLOWING` pra coisa que brilha.
3. Se quiser três desenhos sorteados por bloco, salve também `nome_2` e `nome_3` e coloque o nome em `VARIED`. O total de camadas não pode passar de 256.
4. Rode `python3 scripts/paint_textures.py` pra pintar a versão de 64 px, usada do gráfico médio pra cima.
5. Registre a origem em `CREDITOS.md`.

## Sons

MP3 em `public/sounds`, registrado em `src/audio/audio.ts` e nos créditos. MP3 porque toca em todos os navegadores.
