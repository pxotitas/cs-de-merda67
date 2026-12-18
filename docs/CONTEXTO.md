# Contexto e decisões

## Objetivo

Um jogo no estilo Counter-Strike que abre por link no navegador, pra jogar com os amigos. Pode ser simples, mas tem que funcionar. Meta: partidas de até 10 pessoas, 5 contra 5, em PC com teclado e mouse.

## Decisões

| Decisão | Motivo |
|---|---|
| Navegador | Ninguém precisa instalar nada |
| TypeScript + Vite | Uma linguagem só, e a Vercel publica sem configuração |
| Three.js | Leve e muito documentado. Uma engine completa seria peso extra |
| Colisão própria, sem engine de física | Só há caixas e rampas. Código pequeno, testável e igual em todas as máquinas |
| P2P, com um jogador de host | Sem servidor pra pagar ou manter |
| PeerJS pra conectar | Já traz o servidor público que apresenta os jogadores entre si |
| Vercel | Entrega os arquivos do site. A partida não passa por ela |
| Pixel art 16×16 em formas variadas | Cara de Minecraft, mas com arcos, telhados, barris e quinas cortadas |
| Movimento no jeito do CS 1.6 | Correr vale 250 unidades, e atrito, aceleração no ar e corte de velocidade ao pular (300) seguem as proporções de lá. Segurar espaço não emenda pulos e o W não acelera no ar. Já existiu uma versão mais fácil e rápida, e o grupo pediu pra voltar ao original |
| Nada de capturar teclas do sistema (`keyboard.lock`) | No Wayland isso desliga volume, brilho e atalhos. Por isso agachar é no C, e nunca no Ctrl |
| Jogar sozinho é ser host de uma sala vazia | Um caminho só pras regras, então o que funciona sozinho funciona na sala |
| Nome de inimigo só com a mira em cima | Nome flutuando entregaria a posição de todo mundo |
| Shader próprio em vez dos materiais do Three | A luz já vem gravada na malha, e sobra quase nada por pixel |
| Surf com controle mais forte que o ar comum | Com a aceleração normal ninguém se segura na rampa, e aumentar em tudo estragaria o tiroteio |
| Mapa espelhado em 180° | Os dois times têm exatamente as mesmas condições |

## Alternativas descartadas

- **Servidor do jogo na Vercel:** ela aceita WebSocket, mas jogadores da mesma sala podem cair em instâncias diferentes, e a conexão fecha no limite de duração da função. Manter a partida exigiria um banco externo.
- **Servidor em casa ou VPS:** daria ping mais estável e dificultaria trapaça, mas precisa de máquina ligada ou mensalidade. Se o P2P decepcionar, é o próximo passo: as regras em `src/sim/` não dependem do navegador.

## Limites aceitos

- Se o host fecha a aba, a partida acaba.
- O host joga sem atraso, então tem uma vantagem pequena.
- O host consegue trapacear se quiser. Entre amigos, tudo bem.
- Em algumas redes a conexão direta falha. Veja `REDE.md`.
- Em P2P os jogadores conseguem descobrir o IP uns dos outros. Compartilhe a sala só com quem você conhece.
