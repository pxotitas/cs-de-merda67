# Contexto e decisões

## Objetivo

Um jogo de tiro com cara própria que abre por link no navegador, pra jogar com os amigos. Pode ser simples, mas tem que funcionar. Meta: partidas de até 10 pessoas, 5 contra 5, em PC com teclado e mouse.

Começou inspirado no Counter-Strike, mas a ideia **não é ser um CS**: é um jogo único, bobo e brasileiro, com armas, mapas e humor próprios.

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
| Armas com nome e desenho próprios | Nada de copiar outro jogo. São montadas por código, sem arquivo de modelo |
| Mata-mata ou eliminação, com arma livre | Quem cria a sala escolhe modo, rounds, tempo e se troca de mapa. Dinheiro ficou de fora por enquanto |
| A cruz mostra a abertura real da mira | Ela usa a mesma conta do tiro. O recuo também mexe a câmera, então a bala sai onde a cruz está |
| Bonecos de treino sozinho | Dá pra testar arma sem chamar ninguém |
| Texturas do Pixel Perfection | As geradas por código pareciam artificiais. Essas são desenhadas à mão, combinam entre si e têm licença livre |
| Interface cavalaria da resenha | Pedido da dona: letras no estilo Comic Sans, Papyrus, Jokerman e Curlz, amarelo e brasa, título que entra girando. A bagunça fica nos enfeites; botão e formulário continuam claros |
| Pixel art 16×16 em formas variadas | Cara de Minecraft, mas com arcos, telhados, barris e quinas cortadas |
| Movimento no jeito do CS 1.6 | A corrida normal vale 250 unidades, e atrito e aceleração seguem as proporções de lá |
| Bhop fácil: segurar W e espaço acelera até 360 | Testamos o do 1.6 puro, que exige acertar o tempo do pulo, e o grupo preferiu o fácil. Antes ele ia até 384 com uma corrida 25% mais rápida |
| Corrida com fôlego, ligada por Ctrl ou X | É a dona que pediu o Ctrl. Um toque liga e outro desliga, pra ele não ficar segurado junto do W (Ctrl+W fecha a aba). Agora dá pra trocar nas teclas |
| `keyboard.lock` só com o Esc | Faz o primeiro Esc só pausar em tela cheia. Pedir qualquer outra tecla desliga volume, brilho e atalhos no Wayland |
| Jogar sozinho é ser host de uma sala vazia | Um caminho só pras regras, então o que funciona sozinho funciona na sala |
| Nome de inimigo só com a mira em cima | Nome flutuando entregaria a posição de todo mundo |
| Shader próprio em vez dos materiais do Three | A luz já vem gravada na malha, e sobra quase nada por pixel |
| Surf com controle mais forte que o ar comum | Com a aceleração normal ninguém se segura na rampa, e aumentar em tudo estragaria o tiroteio |
| Mapa espelhado em 180° | Os dois times têm exatamente as mesmas condições |
| Foguete, granada e flecha existem só no host | O convidado vê com o atraso do ping. A exceção é o empurrão do próprio foguete, que ele calcula sozinho, senão o rocket jump sai atrasado |
| Arma e boneco ficam na direita da tela | No meio eles tapavam o alvo. Só mirando a arma vem pro centro, com a alça acima dela, pra não tapar nada |
| Em terceira pessoa a cruz fica parada e o tiro entorta | A câmera vê de outro lugar. Mover a cruz pra mostrar o ponto certo atrapalhava a mira, então `app.ts` acha o que está debaixo dela e desvia só o tiro |
| De fora dos olhos, inimigo que o boneco não enxerga some | A câmera do Alt passava da quina e dava pra espiar. `src/sight.ts` confere a linha dos olhos. Vidro inteiro conta como parede |
| Quem defende não recebe a posição da bombona | Nem olhando a rede dá pra saber, até plantarem. Na bandeira todo mundo vê as duas, pra partida não travar |
| No casual e na eliminação, quem entra ou troca de time no meio do round assiste | Senão bastava trocar de time pra ressuscitar |
| Caixa pequena quebra, caixa grande não | Dá pra saber só de olhar: o caixote é de ripa |
| Tiro para no desenho da peça, e quem anda continua nas caixas | Caixa invisível segurava bala do lado do pinheiro e da pedra. Andar no triângulo exato travaria em cada quina |
| Estado da partida sem reenvio e em binário | Pacote perdido segurava os seguintes, e isso aparecia como ping |
| Só quebra o que não segura nada em cima | Senão a comida da mesa ficaria flutuando |
| Toque ou mouse é decidido pelo ponteiro principal do aparelho | Notebook com tela de toque continua no mouse. Fica em `src/browser/device.ts` |
| No toque, a mira anda mais devagar em cima do inimigo | Compensa o dedo contra o mouse sem mirar sozinha. Não funciona através de parede e dá pra desligar |
| Opções de vídeo não passam do PC pro celular | O gráfico que roda num trava o outro. Armas, bicho, mira e teclas passam |
| Dia e noite pelo relógio do computador | Cinco minutos cada. Ninguém precisa mandar a hora, e ela só muda a imagem |
| A sombra não gira com o sol | Ela é calculada uma vez por mapa. Girar custaria caro em placa fraca |
| Comida e enfeite seguem o tema do mapa | Orelhão, boteco, coxinha e guaraná só na favela |
| Sons de morte só em sequência, embaralhados | Começam na segunda morte sem morrer e não repetem até todos tocarem |
| Bicho não muda o lugar de acertar | Chifre e lã são só enfeite, senão escolher personagem viraria vantagem |
| Textura de 64 px pintada por script | Mantém o desenho de 16 px e a licença, com mais detalhe do gráfico médio pra cima |
| Modelos prontos do Kenney, sem textura | Os montados com caixas ficavam feios. Cada cor vira um quadradinho de uma paleta só, então não somam chamadas de desenho |
| Só ovelhas e parentes como personagem | Pedido da dona, pra tudo combinar. Os 28 bonecos antigos saíram |
| Ovelha low poly com a pincelada do mapa | Cor lisa e contorno preto pareciam de outro jogo. A ovelha usa a textura do reboco tingida de roxo, a mesma luz e a mesma névoa do cenário. A lã é feita de tufos, como a copa das árvores |
| Casas montadas com peças que se encaixam | Parede, quina, cinta e telhado são peças separadas, com as mesmas texturas de antes. A quina é uma peça só, do chão ao telhado, e por isso não abre fresta |
| Sol e lua revidam quando levam tiro | Easter egg pedido pela dona. O host decide, e a vingança vale pra quem atirou, até com a proteção de nascer |
| Contas no Supabase, só com nome e senha | Grátis e sem servidor nosso. Sem e-mail não há o que vazar, mas também não há como recuperar senha |

## Alternativas descartadas

- **Servidor do jogo na Vercel:** ela aceita WebSocket, mas jogadores da mesma sala podem cair em instâncias diferentes, e a conexão fecha no limite de duração da função. Manter a partida exigiria um banco externo.
- **Servidor em casa ou VPS:** daria ping mais estável e dificultaria trapaça, mas precisa de máquina ligada ou mensalidade. Se o P2P decepcionar, é o próximo passo: as regras em `src/sim/` não dependem do navegador.

## Limites aceitos

- Se o host fecha a aba, a partida acaba.
- O host joga sem atraso, então tem uma vantagem pequena.
- O host consegue trapacear se quiser. Entre amigos, tudo bem.
- Em algumas redes a conexão direta falha. Veja `REDE.md`.
- Em P2P os jogadores conseguem descobrir o IP uns dos outros. Na sala pública isso vale pra qualquer um que entrar, e a tela avisa.
