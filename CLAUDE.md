# G.O.A.T

fps 3d de navegador, pra um grupo de amigos jogar junto. nasceu inspirado em counter-strike, mas é pra ter cara própria, com armas, mapas e humor que não existem em outro jogo. várias pessoas mexem neste repo, cada uma com o próprio claude, então é a documentação que guarda o contexto pra todo mundo.

responda em português do brasil. quem está pedindo pode ser iniciante: explique decisões sem jargão desnecessário.

## antes de começar

1. leia `docs/TODO.md` pra saber a fase atual e o critério de pronto da tarefa.
2. leia o documento da área em que vai mexer:
   - rede ou multiplayer: `docs/REDE.md`
   - mapa, peças ou texturas: `docs/MAPA.md`
   - contas, amigos ou banco: `docs/SEGURANCA.md`
   - bots: `docs/BOTS.md`
   - kart ou carros: `docs/KART.md`
   - mudar stack ou arquitetura: `docs/CONTEXTO.md`
3. faça só a tarefa pedida. se o pedido contradiz uma decisão de `docs/CONTEXTO.md`, aponte isso e pergunte.

## comandos

- `npm run dev`: servidor local
- `npm test`: testes
- `npm run check`: tipos, testes e build. tem que passar antes de commitar

## estrutura

```
src/main.ts     entrada: abre o menu na hora e carrega o resto por trás
src/app.ts      liga as partes do jogo
src/loop.ts     loop de quadros, com e sem vsync
src/session/    a partida: host, convidado e sala. sozinho também é host
src/net/        mensagens, peerjs e suavização dos outros jogadores
src/sim/        regras do jogo: movimento, surf, armas, recuo e acerto
src/combat/     só no host: dano, volta no tempo, projéteis, explosões, o que quebra, drops, bombona, bandeiras e peixes
src/bots/       quem joga contra você sozinho: visão, decisão, mira e caminho (leia docs/BOTS.md)
src/kart/       modo kart: pistas, corrida, itens e bots que pilotam (leia docs/KART.md)
src/achievements/ conquistas: lista, contagem e progresso salvo
src/account/    conta, foto, amigos, opções sincronizadas e quem entra na sala
src/pieces/     um arquivo por tipo de peça do mapa (colliders + visual)
src/map/        um arquivo por mapa, lista em index.ts e barreira em world.ts
src/render/     three.js: cena, céu, materiais, câmera, armas, bichos, explosões e telão
src/browser/    tela cheia, mouse, tela sempre acesa e link
src/input/      teclado, mouse, toque e teclas customizáveis
src/audio/      sons
src/ui/         menu, sala, arsenal, opções, HUD, radar e painel do F3
supabase/       banco e função de cadastro das contas
scripts/        pintura das texturas de 64 px, modelos do Kenney, efeitos sonoros e músicas
tests/          testes de sim, tiro, mapa, peças, modos e rede
public/         texturas e sons
```

## regras que não podem quebrar

- **`src/sim/` é puro.** nada de three.js, DOM, `Date.now()` ou `Math.random()`. o host e os clientes rodam este mesmo código, e qualquer diferença faz o jogador "teleportar".
- **a simulação anda em ticks de 1/60 s** (`TICK`). nunca use o tempo do quadro em regra de jogo.
- **o host manda.** dano, vida, placar e posição final saem dele. o cliente envia teclas e mira, nunca "acertei fulano".
- **aleatório do mapa usa `seeded()`**, pra todos verem o mesmo mapa.
- **desempenho:** a referência é uma intel hd 6000. leia `docs/DESEMPENHO.md` antes de mexer em `src/render/`. nada de luz dinâmica, sombra por quadro ou material do three com luz no mapa.
- **cada mapa tem tema.** peça e comida combinam com o lugar; o que é brasileiro fica na favela.
- **nada tirado do cs ou do minecraft:** modelos, sons, texturas e mapas são próprios ou de licença livre, e entram em `docs/CREDITOS.md`. as exceções são os memes pedidos pela dona: quadros, telão, sol, lua, ovelha e os sons de sequência.

## convenções

- unidades: 1 = 1 metro = 16 pixels de textura. Y pra cima, norte = -Z, yaw 0 olha pro norte.
- `PlayerState.y` é a altura dos pés.
- um arquivo por responsabilidade. números de ajuste do jogo ficam em `src/sim/config.ts`.
- código em inglês. textos da tela e documentação em português. a documentação vai em minúsculas e num tom de conversa.
- estilo da interface: cavalaria da resenha. letras no estilo Comic Sans, Papyrus, Jokerman e Curlz (variáveis `--logo`, `--display` e `--label`), painel escuro com moldura de brasa, amarelo como destaque, texto em minúsculas e enfeite bobo animado em `src/ui/silly.ts`. botão, campo e aviso continuam fáceis de ler. sem emoji, degradê ou vidro fosco.
- dependência nova só se resolver um problema real. explique o motivo antes.

## código

- **poucos comentários.** comente só o porquê que o código não mostra. nada de narrar o que a linha faz, nem deixar código comentado ou `TODO` solto: o que falta vai pra `docs/TODO.md`.
- **nomes claros no lugar de comentário.** se precisou explicar um trecho, tente primeiro um nome melhor ou uma função menor.
- **um arquivo por responsabilidade.** passou de umas 250 linhas ou faz duas coisas? divida.
- **mude só o necessário.** não reformate, renomeie nem "melhore" o que está fora da tarefa.
- **siga o que já existe** antes de criar outro jeito de fazer a mesma coisa. procure no repo primeiro.
- **sem `any`, sem `@ts-ignore`, sem desligar teste** pra passar no `check`. se o teste está errado, corrija o teste e diga por quê.
- **regra nova do jogo vem com teste** em `tests/`.
- **nada de número mágico** no meio do código: dê um nome, ou coloque em `src/sim/config.ts`.

## commits e branches

- Conventional Commits em inglês, no imperativo, minúsculo e sem ponto final: `feat: add smoke grenade`. tipos: `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore`.
- **um assunto por commit.** se o título precisa de "and" pra caber, são dois commits. mudança de visual, regra de jogo e documentação vão separadas.
- cada commit tem que passar no `npm run check` sozinho.
- sem `Co-Authored-By` e sem assinatura de ia.
- antes de começar, `git pull --rebase`. nunca use `push --force` na `main`.
- tarefa grande ou arriscada vai em branch com pull request (`feat/smoke-grenade`). a `main` publica sozinha pra todo mundo.
- não commite senha, chave, `dist/`, `node_modules/` nem arquivo de teste seu.

## armadilhas conhecidas

- o ctrl liga a corrida com um toque. não use ctrl **segurado** pra nada: ctrl+W fecha a aba. `navigator.keyboard.lock()` só com `['Escape']`: com outra tecla, no wayland, ele corta volume, brilho e atalhos do sistema.
- mudou mensagem de rede, mapa ou física? aumente `PROTOCOL_VERSION` em `src/net/protocol.ts`.
- a lista `WEAPONS` viaja pela rede pela posição: arma nova entra no fim, e precisa de modelo em `src/render/arms/` (as antigas ficam em `weaponModels.ts` e `oddModels.ts`). arma em par usa `offHand`. bicho novo também entra no fim, em `CHARACTERS`, com o modelo em `src/render/costumes.ts`.
- recuo e espalhamento saem de `stepCombat`, igual no host e no cliente. nunca use `Math.random()` ali, senão o rastro mostra um tiro e o host julga outro.
- pra saber se a pessoa está jogando use `controls.playing`, nunca `pointerLockElement`: no toque não existe trava de mouse. botão novo de toque entra em `src/input/touchLayout.ts`.
- `traceWorld` usa o desenho do mapa, e `stepPlayer` usa as caixas. campo novo no snapshot precisa entrar em `FIELDS`, em `src/net/codec.ts`.
- raio que sai de dentro de um carro passa `car` pra `traceWorld`, senão bate na própria lataria. olhar passa `sight`, pra enxergar pelo vidro.
- tecla nova de jogo entra em `src/input/bindings.ts`, nunca com código fixo em outro lugar.
- modelo sem textura usa o material `palette`: cor com nome em `src/render/palette.ts`, modelo pronto em `src/pieces/kit.json` e `kitMesh.json`. o kit não se edita à mão, sai de `scripts/build_kit.py`. a paleta cabe 256 cores.
- o banco muda por arquivo novo em `supabase/migrations/`. toda tabela nova precisa de RLS.
- o menu não pode parar a partida numa sala. sozinho ele pausa.
- peça a trava do mouse **antes** da tela cheia. entrar em tela cheia gasta a permissão que o clique deu.
- `renderer.setPixelRatio` é sempre 1: o tamanho real vem de `src/render/resolution.ts`.
- rampa com inclinação acima de `MOVE.surfSlope` vira surf: ninguém para em pé nela. pra rampa de andar, fique abaixo disso.
- os números de `MOVE` mudam até onde se pula. se mexer, os testes de `rampas` dizem se os percursos ainda funcionam.
- o navegador recusa travar o mouse por cerca de 1 segundo depois do esc. o menu já avisa.
- som só toca depois de um clique (`audio.unlock()`).
- sombra, fundo e faces escondidas são calculados uma vez, em `Stage.setMap`. parede que abre ou quebra precisa ficar fora da malha do mapa.
- som da partida sai pelos grupos de `src/audio/mix.ts`, que ficam mudos no menu inicial. o grupo `menu` é o único que toca lá, então não use `ui_*` pra coisa que acontece na partida.
- mapa novo precisa de música em `public/music/<id>.mp3`. os efeitos saem de `scripts/build_sounds.py`, com a receita de cada um.
- cada osso de enfeite (`sway`, `dangle`...) encaixa num lugar só por bicho: usar o mesmo duas vezes em pontos diferentes joga um dos pedaços pro lugar do outro.
- parte de fantasia que mexe usa `loosen`, de `src/render/prop.ts`, e o movimento fica em `src/render/flair.ts`.
- a loja do casual solta o mouse com `controls.browse`, sem pausar. não use o menu pra isso.
- escadas têm collider de rampa lisa, de propósito, pra câmera não tremer.
- sem GPU (container, CI) o jogo roda a poucos fps. isso não mede desempenho real.

## ao terminar

1. rode `npm run check`. se mudou algo visível, peça pra pessoa testar no navegador e diga o que olhar.
2. atualize `docs/TODO.md`: marque o que ficou pronto e anote o que descobriu que falta.
3. se tomou uma decisão que afeta os outros, registre em `docs/CONTEXTO.md`.
4. commite seguindo "commits e branches" e dê push ao terminar cada parte.
5. diga com clareza o que não foi testado.
