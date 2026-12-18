# Multiplayer P2P

## Desenho

Um jogador cria a sala e vira o **host**. Os outros se conectam só a ele, em estrela.

```
cliente A ─┐
cliente B ─┼─ host (roda a partida e também joga)
cliente C ─┘
```

O PeerJS usa um servidor público só pra apresentar os navegadores. Depois os dados vão direto por WebRTC, ou por um servidor intermediário (TURN) quando a rede não deixa.

## Onde está cada coisa

| Arquivo | Papel |
|---|---|
| `src/net/protocol.ts` | Formato das mensagens, versão e validação do que chega |
| `src/net/peer.ts` e `link.ts` | Únicos arquivos que conhecem o PeerJS. `link.ts` abre o canal de estado e mede o ping |
| `src/net/codec.ts` | Estado em binário. Campo novo no snapshot entra em `FIELDS` |
| `src/net/interpolation.ts` | Suaviza os outros jogadores |
| `src/net/ticker.ts` | Relógio que não congela com a aba escondida |
| `src/session/hostSession.ts` | A partida de verdade. Jogar sozinho usa ela também |
| `src/session/clientSession.ts` | A partida vista por um convidado, com previsão |
| `src/session/room.ts` | Liga sessão e rede: entrada, saída, troca de mapa e de time |
| `src/combat/` | Julgamento dos tiros no host e os eventos que saem dele |
| `src/combatPresenter.ts` | Som, clarão e avisos na tela |
| `src/render/avatar*.ts` | Boneco, esqueleto e nome |

`src/session/hostSession.ts` e `clientSession.ts` não sabem nada de rede: recebem uma função que envia. É isso que deixa testar com rede de mentira.

## Entrar na sala

1. O host gera um código de 6 caracteres, como `K7QF2M`.
2. O convite é o link do site com o código no final.
3. Quem entra manda `hello` com a versão do protocolo, o nome, o personagem e, se tiver conta, um **bilhete** de uso único.
4. O host troca o bilhete pelo nome da conta no Supabase. Assim ninguém se passa por outra pessoa.
5. O host responde `welcome` (id, mapa, semente dos quadros e lista) ou `reject` (cheia, versão diferente, expulso ou só pra amigos).

Sala privada não fala com o Supabase. Salas pra amigos e públicas aparecem na lista, por `src/account/gate.ts`.

## Dois canais por jogador

| Canal | Como é aberto | Uso |
|---|---|---|
| `events` | o do próprio PeerJS, que sempre chega | `hello`, `team`, `loadout`, `welcome`, `reject`, `members`, `map`, `kill`, `chat` |
| `state` | `openStateChannel`, na mesma conexão, sem ordem e sem reenvio | Entradas e posições, em binário. O convidado manda 60 vezes por segundo. O host também, ou 30 com mais de 4 convidados |

O PeerJS não sabe abrir canal sem reenvio: com `reliable: false` ele só desliga a ordem, e um pacote perdido segurava os outros. Toda mensagem de `state` leva um número, e as antigas são ignoradas. O que acontece uma vez só (tiro, acerto, dano) vai em `news`, repetido por 8 ticks.

`epoch` sobe a cada troca de mapa. Mensagem com `epoch` diferente é da partida anterior e vai pro lixo.

## Como fica fluido

- **Seu jogador** anda na hora, com `stepPlayer`. Quando chega um snapshot, ele volta pra posição do host e refaz as entradas que o host ainda não viu. A diferença que sobrar some aos poucos em `correction`, só na câmera.
- **Os outros** aparecem um pouco no passado, entre dois snapshots. O tanto acompanha a rede: uns 45 ms numa boa, até 200 ms numa ruim (`Interpolation`).
- Cada pacote repete as últimas 12 entradas, então perder alguns não atrapalha.
- A mira é arredondada por `quantizeYaw` **antes** da previsão. Se cada lado usar um número diferente, a previsão erra sempre.

## Como o tiro funciona

1. O cliente manda só teclas, mira e `seen`: o tick do host em que ele está vendo os outros.
2. Ele já mostra o próprio tiro na hora (som, rastro, recuo), porque `stepCombat` dá o mesmo resultado dos dois lados.
3. O host refaz o tiro. `Referee` põe cada alvo onde ele estava em `seen`, até 350 ms atrás (`COMBAT.maxRewind`), e decide o dano.
4. O resultado volta no snapshot: em `news`: tiros dos outros, quem você acertou e quem acertou você. Morte vai em `kill`, pelo canal `events`.

O limite de 350 ms cobre a interpolação mais uns 250 ms de ping. Quem estiver pior que isso precisa mirar na frente do alvo.

## O que voa e o que quebra

`src/combat/arena.ts` roda só no host e cuida de foguete, granada, flecha, caixote, vidro, barril e do que cai deles. No snapshot vão:

| Campo | O que é |
|---|---|
| `flying` | Projéteis no ar: id, arma e posição |
| `blasts` | Explosões recentes. Repetem por 24 ticks, caso um pacote se perca, e o convidado ignora id repetido |
| `broken` | O que está quebrado, pela posição em `breakablesOf`. Os dois lados tiram a colisão com `BreakableField` |
| `drops` | Munição, curativo e granada no chão |
| `snacks` | Um bit por comida já comida |
| `match` | Fase, modo, round, tempo e placar |
| `bomb` | A bombona do casual, já com o que o time pode saber (`src/combat/bomb.ts`) |
| `flags` | As duas bandeiras (`src/combat/flags.ts`) |
| `pets` | Peixes de tênis: id, tipo, posição e pra onde olham |

O empurrão da explosão chega pelo próprio estado do jogador, como uma correção. O do próprio foguete é previsto em `src/session/ownBlasts.ts`.

O chat passa pelo host, que limpa o texto, limita a 5 mensagens a cada 6 segundos por pessoa e só entrega mensagem de time pro time.

## Cuidados

- **Mudou mensagem, mapa ou física?** Aumente `PROTOCOL_VERSION`. Sem isso, quem está com a página antiga aberta entra na sala e fica tremendo.
- **Nunca confie no cliente.** `readCommands` e `readHello` descartam o que vier torto, o host aceita até 150 mensagens por segundo de cada um, e o `budget` em `hostSession.ts` impede mandar entradas a mais pra correr mais rápido.
- **O convidado também não confia no host.** `readHostEvent` e `readSnapshot` conferem tudo antes de usar.
- **Janela coberta ou minimizada:** o navegador para de desenhar. O `BackgroundTicker` assume depois de 50 ms sem quadro.
- **Pausa:** numa sala, o menu não para a partida. Sozinho, para.
- **Ping alto:** o F3 mostra o ping da rede, a resposta (que soma os quadros dos dois lados) e se a conexão passa por servidor intermediário. Os do PeerJS ficam nos EUA e na Europa, então pra quem está no Brasil isso soma uns 200 ms. Host com fps baixo também atrasa todo mundo.
- **Redes difíceis:** CGNAT e redes de escola podem bloquear a conexão direta. O PeerJS traz servidores TURN públicos por padrão, sem garantia. Se alguém do grupo não conectar, teste outro TURN antes de mexer no resto.
- **Chave de TURN não vai pro repo.** Tudo que o site usa fica visível pra quem abre.

## Como testar

`npm test` roda host e convidado com atraso, variação e perda simulados.

No navegador:

1. Duas janelas lado a lado no mesmo PC.
2. Dois PCs na mesma casa.
3. Dois PCs em internets diferentes. **Só este teste prova que funciona.**

Pra usar um servidor de salas próprio, rode `npx peer --port 9000` e faça o build com `VITE_PEER_SERVER=http://localhost:9000/`.
