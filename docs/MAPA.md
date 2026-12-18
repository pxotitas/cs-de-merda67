# Mapa, peças e texturas

## Orientação

- 1 unidade = 1 metro. O jogador tem 1,8 m de altura e 0,6 m de largura.
- `at: [x, y, z]` é o centro da **base** da peça.
- Norte é -Z. Uma peça com `turn: 0` tem a frente (ou a subida) pro norte.
- `turn` gira 90° no sentido anti-horário, visto de cima: 0 norte, 1 oeste, 2 sul, 3 leste.
- Aperte F3 no jogo pra ver a posição dos seus pés.

## Mexer no mapa vila

Fica em `src/map/vila.ts`. Você edita só a metade azul (z positivo). A vermelha é gerada girando tudo 180°. O que fica exatamente no meio vai em `center`.

```ts
{ kind: 'crate', at: [3.7, 0, 13.4], size: 1.2 },
{ kind: 'stairs', at: [-14, 0, 15.5], size: [3, 2.05, 3], material: 'stone_bricks' },
```

Medidas úteis:

| O quê | Limite |
|---|---|
| Degrau que sobe andando | 0,55 m |
| Altura do pulo | cerca de 1,2 m |
| Vão pra passar em pé | 1,8 m |
| Vão pra passar agachado | 1,3 m |
| Corredor confortável | 2 m ou mais |

`npm test` confere se os spawns estão livres, se dá pra chegar em tudo que importa e se ninguém foge do mapa.

## Peças

`barrel`, `block`, `bush`, `crate`, `fence`, `floor`, `fountain`, `hill`, `lamp`, `opening` (arco, porta ou janela), `plants`, `rock`, `roof`, `sandbags`, `stairs` (com `smooth` vira rampa), `stall`, `tower`, `tree`.

Moita, mato e caminho no chão não têm colisão.

### Criar uma peça nova

1. Copie um arquivo simples de `src/pieces/`, como `barrel.ts`.
2. Escreva `colliders` (as caixas que seguram o jogador) e `build` (as formas visíveis), com origem no centro da base.
3. Registre em `src/pieces/index.ts`: no tipo `Piece` e na lista `KINDS`.

Use as formas de `geometry.ts`:

- `chamferBox`: caixa com quinas cortadas
- `lathe`: formas redondas com poucos lados
- `convex`: qualquer forma convexa a partir de pontos

A ideia do visual é pixel art em formas variadas. Se a peça nova parece só um cubo, corte quinas, incline algo ou junte duas formas.

## Texturas

PNG de 16×16 em `public/textures`, com bordas que se repetem sem emenda. Pra adicionar:

1. Salve o PNG com nome em `snake_case`.
2. Coloque o nome em `src/render/materials.ts`: `SOLID` pra comum, `CUTOUT` pra transparente, `GLOWING` pra coisa que brilha.
3. Registre a origem em `CREDITOS.md`.

## Sons

MP3 em `public/sounds`, registrado em `src/audio/audio.ts` e nos créditos. MP3 porque toca em todos os navegadores.
