# Multiplayer P2P

**Nada daqui está implementado.** É o plano da fase 2. Se a prática mostrar outro caminho, mude este arquivo junto com o código.

## Desenho

Um jogador cria a sala e vira o **host**. Os outros se conectam só a ele, em estrela.

```
cliente A ─┐
cliente B ─┼─ host (roda a partida e também joga)
cliente C ─┘
```

O PeerJS usa um servidor público só pra apresentar os navegadores. Depois os dados vão direto por WebRTC, ou por um servidor intermediário (TURN) quando a rede não deixa.

## Entrar na sala

1. O host gera um código curto, como `K7QF`, e registra o peer `csdm67-K7QF`.
2. O convite é o link do site com `#K7QF` no final.
3. Quem abre o link escolhe um nome e conecta.
4. O host confere a versão do protocolo e responde com id, time e estado atual. Versão diferente recebe um aviso pra recarregar a página.

## Dois canais por jogador

| Canal | Opção no PeerJS | Uso |
|---|---|---|
| `events` | `reliable: true` | Entrar, sair, morte, placar, fim de round |
| `state` | `reliable: false` | Entradas e posições, muitas vezes por segundo |

No PeerJS 1.5, `reliable: false` desliga a **ordem**, mas ainda reenvia pacotes perdidos. Por isso toda mensagem de `state` leva o número do tick, e as antigas são ignoradas.

## Mensagens

| Mensagem | Direção | Conteúdo | Frequência |
|---|---|---|---|
| `input` | cliente → host | As últimas entradas ainda não confirmadas, com número | 30/s |
| `snapshot` | host → clientes | Tick, posição de todos e a última entrada processada de cada um | 20/s |
| `event` | host → clientes | Algo que aconteceu uma vez | Quando acontece |

## Como ficar fluido

- **Seu jogador:** anda na hora, com `stepPlayer`. Quando chega um snapshot, volte pra posição do host e reaplique as entradas que ele ainda não viu.
- **Os outros:** desenhe uns 100 ms no passado, interpolando entre dois snapshots.
- **Tiro (fase 3):** o host volta os alvos pro instante que o atirador estava vendo, com limite de 200 ms.

## Cuidados

- **Aba do host em segundo plano:** o navegador quase congela timers e quadros. Dispare o loop do host por um Web Worker e avise o host pra não minimizar.
- **Nunca confie no cliente:** valide tipo, tamanho e limites de tudo que chega, e limite as entradas aceitas por segundo.
- **Pausa:** no multiplayer, abrir o menu não pode pausar a partida. Hoje `app.ts` só avança o jogo com o mouse travado.
- **Mapa e quadros:** o host manda o `id` do mapa e a semente dos quadros (`createMapMesh`), senão cada um vê as imagens em paredes diferentes. Hoje a semente vem do relógio, em `app.ts`.
- **Queda no mapa rampas:** o respawn de quem passa de `voidY` está em `game.ts`, e precisa passar pro host.
- **Redes difíceis:** CGNAT e redes de escola podem bloquear a conexão direta. O PeerJS traz servidores TURN públicos por padrão, sem garantia. Se alguém do grupo não conectar, teste outro TURN antes de mexer no resto.
- **Chave de TURN não vai pro repo.** Tudo que o site usa fica visível pra quem abre.

## Como testar

1. Duas janelas lado a lado no mesmo PC. Duas abas não servem, porque a de trás congela.
2. Dois PCs na mesma casa.
3. Dois PCs em internets diferentes. **Só este teste prova que funciona.**
