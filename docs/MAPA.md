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

Você edita só a metade azul (z positivo). `bothHalves` gera a vermelha girando tudo 180° e troca azul por vermelho. O que fica exatamente no meio vai em `center`.

```ts
{ kind: 'crate', at: [3.7, 0, 13.4], size: 1.2 },
{ kind: 'stairs', at: [-14, 0, 15.5], size: [3, 2.05, 3], material: 'stone_bricks' },
```

### Criar um mapa novo

1. Copie o mapa mais parecido e troque `id`, `name` e `about`.
2. `halfSize` define a barreira invisível em volta. Ninguém passa dela.
3. `ground: null` faz um mapa suspenso. Quem cai abaixo de `voidY` volta pro spawn.
4. Preencha `posterSpots` com pelo menos 6 paredes livres de 1,4 m.
5. Coloque um telão (`picture` com `image: 'baldi'`) perto de cada spawn.
6. Registre em `src/map/index.ts` e salve em `public/maps` a arte do menu (`<id>.webp`, 1600×900) e a miniatura (`<id>-mini.webp`, 320×240).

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

`npm test` confere spawns, barreira, quadros, caminhos e esconderijos, e faz um robô descer o mapa rampas surfando e no bhop.

## Quadros e telão

A cada carregamento, 6 lugares de `posterSpots` são sorteados pras imagens de `public/posters`. Pra adicionar uma imagem, salve um JPG quadrado de 512 px ali e coloque o nome em `POSTERS`, em `src/render/materials.ts`.

O telão toca `public/video/baldi.mp4`, sem som e só durante o jogo.

## Peças

- **Construção:** `awning`, `block`, `column`, `floor`, `island`, `opening` (arco, porta ou janela), `ramp` (surf), `roof`, `stairs` (com `smooth` vira rampa), `tower`
- **Natureza:** `bush`, `hedge`, `hill`, `palm`, `plants`, `rock`, `tree`
- **Móveis e objetos:** `barrel`, `bed`, `bench`, `cart`, `container`, `crate`, `fence`, `fountain`, `lamp`, `picture`, `pot`, `rug`, `sandbags`, `shelf`, `stall`, `table`, `tank`, `tomb`, `well`, `windmill`
- **Esconderijos:** `hay` (entra agachado), `wardrobe` (a cortina não segura ninguém), `hedge` (dá pra sumir dentro)

Moita, cerca viva, mato, tapete e caminho no chão não têm colisão.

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
3. Se quiser três desenhos sorteados por bloco, salve também `nome_2` e `nome_3` e coloque o nome em `VARIED`. O total de arquivos não pode passar de 64.
4. Registre a origem em `CREDITOS.md`.

## Sons

MP3 em `public/sounds`, registrado em `src/audio/audio.ts` e nos créditos. MP3 porque toca em todos os navegadores.
