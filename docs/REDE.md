# multiplayer p2p

## como é montado

um jogador cria a sala e vira o **host**. os outros se conectam só nele.

```
cliente A ─┐
cliente B ─┼─ host (roda a partida e também joga)
cliente C ─┘
```

o peerjs usa um servidor público só pra apresentar os navegadores. depois os dados vão direto por webrtc, ou por um servidor intermediário (TURN) quando a rede não deixa.

## onde está cada coisa

| arquivo | papel |
|---|---|
| `src/net/protocol.ts` | formato das mensagens, versão e validação do que chega |
| `src/net/peer.ts` e `link.ts` | únicos arquivos que conhecem o peerjs. `link.ts` abre o canal de estado e mede o ping |
| `src/net/codec.ts` | estado em binário. campo novo no snapshot entra em `FIELDS` |
| `src/net/interpolation.ts` | suaviza os outros jogadores |
| `src/net/ticker.ts` | relógio que não congela com a aba escondida |
| `src/session/hostSession.ts` | a partida de verdade. jogar sozinho usa ela também |
| `src/session/clientSession.ts` | a partida vista por um convidado, com previsão |
| `src/session/room.ts` | liga sessão e rede: entrada, saída, troca de mapa e de time |
| `src/combat/` | julgamento dos tiros no host e os eventos que saem dele |
| `src/combatPresenter.ts` | som, clarão e avisos na tela |
| `src/render/avatar*.ts` | boneco, esqueleto e nome |

`src/session/hostSession.ts` e `clientSession.ts` não sabem nada de rede: recebem uma função que envia. é por isso que dá pra testar com rede de mentira.

## entrar na sala

1. o host gera um código de 6 caracteres, como `K7QF2M`.
2. o convite é o link do site com o código no final.
3. quem entra manda `hello` com a versão do protocolo, o nome, o personagem e, se tiver conta, um bilhete de uso único.
4. o host troca o bilhete pelo nome da conta no supabase. assim ninguém se passa por outra pessoa.
5. o host responde `welcome` (id, mapa, semente dos quadros e lista) ou `reject` (cheia, versão diferente, expulso ou só pra amigos).

sala privada não fala com o supabase. salas pra amigos e públicas aparecem na lista, por `src/account/gate.ts`.

## dois canais por jogador

| canal | como é aberto | uso |
|---|---|---|
| `events` | o do próprio peerjs, que sempre chega | `hello`, `team`, `loadout`, `welcome`, `reject`, `members`, `map`, `kill`, `chat` |
| `state` | `openStateChannel`, na mesma conexão, sem ordem e sem reenvio | entradas e posições, em binário. o convidado manda 60 vezes por segundo. o host também, ou 30 com mais de 4 convidados |

o peerjs não sabe abrir canal sem reenvio: com `reliable: false` ele só desliga a ordem, e um pacote perdido segurava os outros. toda mensagem de `state` leva um número, e as antigas são ignoradas. o que acontece uma vez só (tiro, acerto, dano) vai em `news`, repetido por 8 ticks.

`epoch` sobe a cada troca de mapa. mensagem com `epoch` diferente é da partida anterior e vai pro lixo.

## como fica fluido

- seu jogador anda na hora, com `stepPlayer`. quando chega um snapshot, ele volta pra posição do host e refaz as entradas que o host ainda não viu. a diferença que sobrar some aos poucos em `correction`, só na câmera.
- os outros aparecem um pouco no passado, entre dois snapshots. o tanto acompanha a rede: uns 45 ms numa boa, até 200 ms numa ruim (`Interpolation`).
- cada pacote repete as últimas 12 entradas, então perder alguns não atrapalha.
- a mira é arredondada por `quantizeYaw` antes da previsão. se cada lado usar um número diferente, a previsão erra sempre.

## como o tiro funciona

1. o cliente manda só teclas, mira e `seen`: o tick do host em que ele está vendo os outros.
2. ele já mostra o próprio tiro na hora (som, rastro, recuo), porque `stepCombat` dá o mesmo resultado dos dois lados.
3. o host refaz o tiro. `Referee` põe cada alvo onde ele estava em `seen`, até 350 ms atrás (`COMBAT.maxRewind`), e decide o dano.
4. o resultado volta no snapshot, em `news`: tiros dos outros, quem você acertou e quem acertou você. morte vai em `kill`, pelo canal `events`.

o limite de 350 ms cobre a interpolação mais uns 250 ms de ping. quem estiver pior que isso precisa mirar na frente do alvo.

## o que voa e o que quebra

`src/combat/arena.ts` roda só no host e cuida de foguete, granada, flecha, caixote, vidro, barril e do que cai deles. no snapshot vão:

| campo | o que é |
|---|---|
| `flying` | projéteis no ar: id, arma e posição |
| `blasts` | explosões recentes. repetem por 24 ticks, caso um pacote se perca, e o convidado ignora id repetido |
| `broken` | o que está quebrado, pela posição em `breakablesOf`. os dois lados tiram a colisão com `BreakableField` |
| `drops` | munição, curativo, granada e bugiganga no chão |
| `snacks` | um bit por comida já comida |
| `match` | fase, modo, round, tempo e placar |
| `bomb` | a bombona do casual, já com o que o time pode saber (`src/combat/bomb.ts`) |
| `shop` | dinheiro, colete e compras de cada um no casual (`src/session/casual.ts`) |
| `guns` | armas no chão (`src/combat/looseGuns.ts`) |
| `nextbot`, `strollers` | a imagem que saiu do quadro e as que passeiam: posição, imagem e se está atrás de alguém |
| `flags` | as duas bandeiras (`src/combat/flags.ts`) |
| `pets` | peixes de tênis: id, tipo, posição e pra onde olham |

comprar, vender e largar arma vai do convidado pro host no evento `trade`. o host confere o dinheiro, o lugar e a hora antes de aceitar.

o empurrão da explosão chega pelo próprio estado do jogador, como uma correção. o do próprio foguete é previsto em `src/session/ownBlasts.ts`.

o chat passa pelo host, que limpa o texto, limita a 5 mensagens a cada 6 segundos por pessoa e só entrega mensagem de time pro time.

## cuidados

- **mudou mensagem, mapa ou física?** aumente `PROTOCOL_VERSION`. sem isso, quem está com a página antiga aberta entra na sala e fica tremendo.
- **nunca confie no cliente.** `readCommands` e `readHello` descartam o que vier torto, o host aceita até 150 mensagens por segundo de cada um, e o `budget` em `hostSession.ts` impede mandar entradas a mais pra correr mais rápido.
- o convidado também não confia no host. `readHostEvent` e `readSnapshot` conferem tudo antes de usar.
- janela coberta ou minimizada: o navegador para de desenhar. o `BackgroundTicker` assume depois de 50 ms sem quadro.
- pausa: numa sala, o menu não para a partida. sozinho, para.
- ping alto: o F3 mostra o ping da rede, a resposta (que soma os quadros dos dois lados) e se a conexão passa por servidor intermediário. os do peerjs ficam nos eua e na europa, então pra quem está no brasil isso soma uns 200 ms. host com fps baixo também atrasa todo mundo.
- redes difíceis: CGNAT e redes de escola podem bloquear a conexão direta. `src/net/dial.ts` tenta três vezes, a última só pelo servidor intermediário, e explica na tela o que a rede não deixou. o peerjs traz servidores TURN públicos por padrão, por udp e tcp, sem garantia. se alguém continuar de fora, o próximo passo é um TURN nosso.
- **chave de TURN não vai pro repo.** tudo que o site usa fica visível pra quem abre.

## como testar

`npm test` roda host e convidado com atraso, variação e perda simulados.

no navegador:

1. duas janelas lado a lado no mesmo pc.
2. dois pcs na mesma casa.
3. dois pcs em internets diferentes. **só esse teste prova que funciona.**

pra usar um servidor de salas próprio, rode `npx peer --port 9000` e faça o build com `VITE_PEER_SERVER=http://localhost:9000/`.
