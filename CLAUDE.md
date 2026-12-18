# cs de merda

FPS 3D de navegador inspirado em Counter-Strike, pra um grupo de amigos jogar junto. Várias pessoas mexem neste repo, cada uma com o próprio Claude, então a documentação é a memória compartilhada do projeto.

Responda em português do Brasil. Quem está pedindo pode ser iniciante: explique decisões sem jargão desnecessário.

## Antes de começar

1. Leia `docs/TODO.md` pra saber a fase atual e o critério de pronto da tarefa.
2. Leia o documento da área em que vai mexer:
   - rede ou multiplayer: `docs/REDE.md`
   - mapa, peças ou texturas: `docs/MAPA.md`
   - mudar stack ou arquitetura: `docs/CONTEXTO.md`
3. Faça só a tarefa pedida. Se o pedido contradiz uma decisão de `docs/CONTEXTO.md`, aponte isso e pergunte.

## Comandos

- `npm run dev`: servidor local
- `npm test`: testes
- `npm run check`: tipos, testes e build. Tem que passar antes de commitar

## Estrutura

```
src/main.ts     entrada: confere o WebGL e mostra falhas de abertura
src/app.ts      liga as partes e roda o loop de quadros
src/game.ts     loop de ticks fixos, respawn e sons do jogador local
src/sim/        regras do jogo: movimento, colisão e surf
src/pieces/     um arquivo por tipo de peça do mapa (colliders + visual)
src/map/        um arquivo por mapa, lista em index.ts e barreira em world.ts
src/render/     Three.js: cena, céu, materiais, câmera, braços e telão
src/browser/    tela cheia, tela sempre acesa e link
src/input/      teclado e mouse
src/audio/      sons
src/ui/         menu, opções, HUD, radar e painel do F3
tests/          testes de sim e mapa
public/         texturas e sons
```

## Regras que não podem quebrar

- **`src/sim/` é puro.** Nada de Three.js, DOM, `Date.now()` ou `Math.random()`. O host e os clientes rodam este mesmo código, e qualquer diferença faz o jogador "teleportar".
- **A simulação anda em ticks de 1/60 s** (`TICK`). Nunca use o tempo do quadro em regra de jogo.
- **O host manda.** Dano, vida, placar e posição final saem dele. O cliente envia teclas e mira, nunca "acertei fulano".
- **Aleatório do mapa usa `seeded()`**, pra todos verem o mesmo mapa.
- **Desempenho:** a referência é uma Intel HD 6000. Peças com o mesmo material viram uma malha só em `mapMesh.ts`. Não adicione luz dinâmica nem sombra atualizada por quadro.
- **Nada tirado do CS ou do Minecraft:** modelos, sons, texturas e mapas são próprios ou de licença livre, e entram em `docs/CREDITOS.md`. Os memes dos quadros e do telão são a única exceção, pedida pela dona do projeto.

## Convenções

- Unidades: 1 = 1 metro = 16 pixels de textura. Y pra cima, norte = -Z, yaw 0 olha pro norte.
- `PlayerState.y` é a altura dos pés.
- Um arquivo por responsabilidade. Números de ajuste do jogo ficam em `src/sim/config.ts`.
- Código em inglês. Textos da tela e documentação em português.
- Poucos comentários: só o que o código não mostra sozinho.
- Estilo da interface: menus de PC do começo dos anos 2000. Janelas verde-oliva com borda em relevo, destaque âmbar, HUD verde, texto em minúsculas, sem emoji e sem cantos arredondados.
- Dependência nova só se resolver um problema real. Explique o motivo antes.

## Armadilhas conhecidas

- Agachar é no C porque Ctrl+W fecha a aba. O Ctrl só funciona em tela cheia no Chrome e no Edge, onde dá pra segurar essas teclas.
- Rampa com inclinação acima de `MOVE.surfSlope` vira surf: ninguém para em pé nela. Pra rampa de andar, fique abaixo disso.
- Os números de `MOVE` mudam até onde se pula. Se mexer, os testes de `rampas` dizem se os percursos ainda funcionam.
- O navegador recusa travar o mouse por cerca de 1 segundo depois do Esc. O menu já avisa.
- Som só toca depois de um clique (`audio.unlock()`).
- As sombras são calculadas uma vez só. Se mexer no mapa durante o jogo, marque `shadowMap.needsUpdate`.
- Escadas têm collider de rampa lisa, de propósito, pra câmera não tremer.
- Sem GPU (container, CI) o jogo roda a poucos fps. Isso não mede desempenho real.

## Ao terminar

1. Rode `npm run check`. Se mudou algo visível, peça pra pessoa testar no navegador e diga o que olhar.
2. Atualize `docs/TODO.md`: marque o que ficou pronto e anote o que descobriu que falta.
3. Se tomou uma decisão que afeta os outros, registre em `docs/CONTEXTO.md`.
4. Commit em Conventional Commits, em inglês (`feat:`, `fix:`, `docs:`), um assunto por commit, sem `Co-Authored-By`.
5. Diga com clareza o que não foi testado.
