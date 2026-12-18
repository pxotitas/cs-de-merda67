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
| Armas com nome e desenho próprios | Nada de copiar o CS, e os nomes combinam com o jogo. As 18 são montadas por código, sem arquivo de modelo |
| Mata-mata em times, com arma livre | Dá pra jogar já, sem esperar rounds e dinheiro da fase 4 |
| A cruz mostra a abertura real da mira | Ela usa a mesma conta do tiro. O recuo também mexe a câmera, então a bala sai onde a cruz está |
| Bonecos de treino sozinho | Dá pra testar arma sem chamar ninguém |
| Texturas do Pixel Perfection | As geradas por código pareciam artificiais. Essas são desenhadas à mão, combinam entre si e têm licença livre |
| Interface moderna em blocos | Painéis escuros cor de pedra, âmbar como único destaque e canto cortado em degraus. As abas e o botão de jogar seguem a organização do CS atual |
| Pixel art 16×16 em formas variadas | Cara de Minecraft, mas com arcos, telhados, barris e quinas cortadas |
| Movimento no jeito do CS 1.6 | A corrida normal vale 250 unidades, e atrito e aceleração seguem as proporções de lá |
| Bhop fácil: segurar W e espaço acelera até 360 | Testamos o do 1.6 puro, que exige acertar o tempo do pulo, e o grupo preferiu o fácil. Antes ele ia até 384 com uma corrida 25% mais rápida |
| Corrida com fôlego, ligada por Ctrl ou X | É a dona que pediu o Ctrl. Um toque liga e outro desliga, pra ele não ficar segurado junto do W (Ctrl+W fecha a aba). O X existe pra quem joga em janela |
| Nada de capturar teclas do sistema (`keyboard.lock`) | No Wayland isso desliga volume, brilho e atalhos. Por isso agachar é no C |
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
