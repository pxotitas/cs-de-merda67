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
| `src/net/peer.ts` | Único arquivo que conhece o PeerJS |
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

1. O host gera um código curto, como `K7QF`, e registra o peer `csdc-K7QF`.
2. O convite é o link do site com `#K7QF` no final.
3. Quem entra manda `hello` com a versão do protocolo e o nome.
4. O host responde `welcome` (id, mapa, semente dos quadros e lista) ou `reject` (sala cheia ou versão diferente).

## Dois canais por jogador

| Canal | Opção no PeerJS | Uso |
|---|---|---|
| `events` | `reliable: true` | `hello`, `team`, `loadout`, `welcome`, `reject`, `members`, `map`, `kill` |
| `state` | `reliable: false` | Entradas e posições, 30 vezes por segundo |

No PeerJS 1.5, `reliable: false` desliga a **ordem**, mas ainda reenvia pacotes perdidos. Por isso toda mensagem de `state` leva um número, e as antigas são ignoradas.

`epoch` sobe a cada troca de mapa. Mensagem com `epoch` diferente é da partida anterior e vai pro lixo.

## Como fica fluido

- **Seu jogador** anda na hora, com `stepPlayer`. Quando chega um snapshot, ele volta pra posição do host e refaz as entradas que o host ainda não viu. A diferença que sobrar some aos poucos em `correction`, só na câmera.
- **Os outros** aparecem 100 ms no passado, entre dois snapshots.
- Cada pacote repete as últimas 12 entradas, então perder alguns não atrapalha.
- A mira é arredondada por `quantizeYaw` **antes** da previsão. Se cada lado usar um número diferente, a previsão erra sempre.

## Como o tiro funciona

1. O cliente manda só teclas, mira e `seen`: o tick do host em que ele está vendo os outros.
2. Ele já mostra o próprio tiro na hora (som, rastro, recuo), porque `stepCombat` dá o mesmo resultado dos dois lados.
3. O host refaz o tiro. `Referee` põe cada alvo onde ele estava em `seen`, até 350 ms atrás (`COMBAT.maxRewind`), e decide o dano.
4. O resultado volta no snapshot: `shots` dos outros, `hits` de quem acertou e `hurts` de quem levou. Morte vai em `kill`, pelo canal `events`.

O limite de 350 ms cobre 100 ms da interpolação mais uns 250 ms de ping. Quem estiver pior que isso precisa mirar na frente do alvo.

## Cuidados

- **Mudou mensagem, mapa ou física?** Aumente `PROTOCOL_VERSION`. Sem isso, quem está com a página antiga aberta entra na sala e fica tremendo.
- **Nunca confie no cliente.** `readCommands` e `readHello` descartam o que vier torto, e o `budget` em `hostSession.ts` impede mandar entradas a mais pra correr mais rápido.
- **Janela coberta ou minimizada:** o navegador para de desenhar. O `BackgroundTicker` assume depois de 50 ms sem quadro.
- **Pausa:** numa sala, o menu não para a partida. Sozinho, para.
- **Redes difíceis:** CGNAT e redes de escola podem bloquear a conexão direta. O PeerJS traz servidores TURN públicos por padrão, sem garantia. Se alguém do grupo não conectar, teste outro TURN antes de mexer no resto.
- **Chave de TURN não vai pro repo.** Tudo que o site usa fica visível pra quem abre.

## Como testar

`npm test` roda host e convidado com atraso, variação e perda simulados.

No navegador:

1. Duas janelas lado a lado no mesmo PC.
2. Dois PCs na mesma casa.
3. Dois PCs em internets diferentes. **Só este teste prova que funciona.**

Pra usar um servidor de salas próprio, rode `npx peer --port 9000` e faça o build com `VITE_PEER_SERVER=http://localhost:9000/`.
