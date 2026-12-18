# shitty fps shooter

FPS 3D de navegador, pra um grupo de amigos jogar junto. Nasceu inspirado em Counter-Strike, mas é pra ter cara própria: armas, mapas e humor que não existem em outro jogo. Várias pessoas mexem neste repo, cada uma com o próprio Claude, então a documentação é a memória compartilhada do projeto.

Responda em português do Brasil. Quem está pedindo pode ser iniciante: explique decisões sem jargão desnecessário.

## Antes de começar

1. Leia `docs/TODO.md` pra saber a fase atual e o critério de pronto da tarefa.
2. Leia o documento da área em que vai mexer:
   - rede ou multiplayer: `docs/REDE.md`
   - mapa, peças ou texturas: `docs/MAPA.md`
   - contas, amigos ou banco: `docs/SEGURANCA.md`
   - mudar stack ou arquitetura: `docs/CONTEXTO.md`
3. Faça só a tarefa pedida. Se o pedido contradiz uma decisão de `docs/CONTEXTO.md`, aponte isso e pergunte.

## Comandos

- `npm run dev`: servidor local
- `npm test`: testes
- `npm run check`: tipos, testes e build. Tem que passar antes de commitar

## Estrutura

```
src/main.ts     entrada: abre o menu na hora e carrega o resto por trás
src/app.ts      liga as partes do jogo
src/loop.ts     loop de quadros, com e sem vsync
src/session/    a partida: host, convidado e sala. Sozinho também é host
src/net/        mensagens, PeerJS e suavização dos outros jogadores
src/sim/        regras do jogo: movimento, surf, armas, recuo e acerto
src/combat/     só no host: dano, volta no tempo, projéteis, explosões, o que quebra, drops, bombona, bandeiras e peixes
src/account/    conta, amigos, opções sincronizadas e quem entra na sala
src/pieces/     um arquivo por tipo de peça do mapa (colliders + visual)
src/map/        um arquivo por mapa, lista em index.ts e barreira em world.ts
src/render/     Three.js: cena, céu, materiais, câmera, armas, bichos, explosões e telão
src/browser/    tela cheia, mouse, tela sempre acesa e link
src/input/      teclado, mouse, toque e teclas customizáveis
src/audio/      sons
src/ui/         menu, sala, arsenal, opções, HUD, radar e painel do F3
supabase/       banco e função de cadastro das contas
scripts/        pintura das texturas de 64 px e conversão dos modelos do Kenney
tests/          testes de sim, tiro, mapa, peças, modos e rede
public/         texturas e sons
```

## Regras que não podem quebrar

- **`src/sim/` é puro.** Nada de Three.js, DOM, `Date.now()` ou `Math.random()`. O host e os clientes rodam este mesmo código, e qualquer diferença faz o jogador "teleportar".
- **A simulação anda em ticks de 1/60 s** (`TICK`). Nunca use o tempo do quadro em regra de jogo.
- **O host manda.** Dano, vida, placar e posição final saem dele. O cliente envia teclas e mira, nunca "acertei fulano".
- **Aleatório do mapa usa `seeded()`**, pra todos verem o mesmo mapa.
- **Desempenho:** a referência é uma Intel HD 6000. Leia `docs/DESEMPENHO.md` antes de mexer em `src/render/`. Nada de luz dinâmica, sombra por quadro ou material do Three com luz no mapa.
- **Cada mapa tem tema.** Peça e comida combinam com o lugar; o que é brasileiro fica na favela.
- **Nada tirado do CS ou do Minecraft:** modelos, sons, texturas e mapas são próprios ou de licença livre, e entram em `docs/CREDITOS.md`. As exceções são os memes pedidos pela dona: quadros, telão, sol, lua, ovelha e os sons de sequência.

## Convenções

- Unidades: 1 = 1 metro = 16 pixels de textura. Y pra cima, norte = -Z, yaw 0 olha pro norte.
- `PlayerState.y` é a altura dos pés.
- Um arquivo por responsabilidade. Números de ajuste do jogo ficam em `src/sim/config.ts`.
- Código em inglês. Textos da tela e documentação em português.
- Estilo da interface: cavalaria da resenha. Letras no estilo Comic Sans, Papyrus, Jokerman e Curlz (variáveis `--logo`, `--display` e `--label`), painel escuro com moldura de brasa, amarelo como destaque, texto em minúsculas e enfeite bobo animado em `src/ui/silly.ts`. Botão, campo e aviso continuam fáceis de ler. Sem emoji, degradê ou vidro fosco.
- Dependência nova só se resolver um problema real. Explique o motivo antes.

## Código

- **Poucos comentários.** Comente só o porquê que o código não mostra. Nada de narrar o que a linha faz, nem deixar código comentado ou `TODO` solto: o que falta vai pra `docs/TODO.md`.
- **Nomes claros no lugar de comentário.** Se precisou explicar um trecho, tente primeiro um nome melhor ou uma função menor.
- **Um arquivo por responsabilidade.** Passou de umas 250 linhas ou faz duas coisas? Divida.
- **Mude só o necessário.** Não reformate, renomeie nem "melhore" o que está fora da tarefa.
- **Siga o que já existe** antes de criar outro jeito de fazer a mesma coisa. Procure no repo primeiro.
- **Sem `any`, sem `@ts-ignore`, sem desligar teste** pra passar no `check`. Se o teste está errado, corrija o teste e diga por quê.
- **Regra nova do jogo vem com teste** em `tests/`.
- **Nada de número mágico** no meio do código: dê um nome, ou coloque em `src/sim/config.ts`.

## Commits e branches

- Conventional Commits em inglês, no imperativo, minúsculo e sem ponto final: `feat: add smoke grenade`. Tipos: `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore`.
- **Um assunto por commit.** Se o título precisa de "and" pra caber, são dois commits. Mudança de visual, regra de jogo e documentação vão separadas.
- Cada commit tem que passar no `npm run check` sozinho.
- Sem `Co-Authored-By` e sem assinatura de IA.
- Antes de começar, `git pull --rebase`. Nunca use `push --force` na `main`.
- Tarefa grande ou arriscada vai em branch com pull request (`feat/smoke-grenade`). A `main` publica sozinha pra todo mundo.
- Não commite senha, chave, `dist/`, `node_modules/` nem arquivo de teste seu.

## Armadilhas conhecidas

- O Ctrl liga a corrida com um toque. Não use Ctrl **segurado** pra nada: Ctrl+W fecha a aba. `navigator.keyboard.lock()` só com `['Escape']`: com outra tecla, no Wayland, ele corta volume, brilho e atalhos do sistema.
- Mudou mensagem de rede, mapa ou física? Aumente `PROTOCOL_VERSION` em `src/net/protocol.ts`.
- A lista `WEAPONS` viaja pela rede pela posição: arma nova entra no fim, e precisa de modelo em `src/render/weaponModels.ts` ou `oddModels.ts`. Bicho novo também entra no fim, em `CHARACTERS`, com o modelo em `src/render/flock.ts`.
- Recuo e espalhamento saem de `stepCombat`, igual no host e no cliente. Nunca use `Math.random()` ali, senão o rastro mostra um tiro e o host julga outro.
- Pra saber se a pessoa está jogando use `controls.playing`, nunca `pointerLockElement`: no toque não existe trava de mouse. Botão novo de toque entra em `src/input/touchLayout.ts`.
- `traceWorld` usa o desenho do mapa, e `stepPlayer` usa as caixas. Campo novo no snapshot precisa entrar em `FIELDS`, em `src/net/codec.ts`.
- Tecla nova de jogo entra em `src/input/bindings.ts`, nunca com código fixo em outro lugar.
- Modelo sem textura usa o material `palette`: cor com nome em `src/render/palette.ts`, modelo pronto em `src/pieces/kit.json` e `kitMesh.json`. O kit não se edita à mão, sai de `scripts/build_kit.py`. A paleta cabe 256 cores.
- O banco muda por arquivo novo em `supabase/migrations/`. Toda tabela nova precisa de RLS.
- O menu não pode parar a partida numa sala. Sozinho ele pausa.
- Peça a trava do mouse **antes** da tela cheia. Entrar em tela cheia gasta a permissão que o clique deu.
- `renderer.setPixelRatio` é sempre 1: o tamanho real vem de `src/render/resolution.ts`.
- Rampa com inclinação acima de `MOVE.surfSlope` vira surf: ninguém para em pé nela. Pra rampa de andar, fique abaixo disso.
- Os números de `MOVE` mudam até onde se pula. Se mexer, os testes de `rampas` dizem se os percursos ainda funcionam.
- O navegador recusa travar o mouse por cerca de 1 segundo depois do Esc. O menu já avisa.
- Som só toca depois de um clique (`audio.unlock()`).
- Sombra, fundo e faces escondidas são calculados uma vez, em `Stage.setMap`. Parede que abre ou quebra precisa ficar fora da malha do mapa.
- Escadas têm collider de rampa lisa, de propósito, pra câmera não tremer.
- Sem GPU (container, CI) o jogo roda a poucos fps. Isso não mede desempenho real.

## Ao terminar

1. Rode `npm run check`. Se mudou algo visível, peça pra pessoa testar no navegador e diga o que olhar.
2. Atualize `docs/TODO.md`: marque o que ficou pronto e anote o que descobriu que falta.
3. Se tomou uma decisão que afeta os outros, registre em `docs/CONTEXTO.md`.
4. Commite seguindo "Commits e branches" e dê push ao terminar cada parte.
5. Diga com clareza o que não foi testado.
