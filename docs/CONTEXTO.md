# contexto e decisões

## a ideia

um jogo de tiro com cara própria, que abre por link no navegador, pra jogar com os amigos. pode ser simples, mas tem que funcionar. a meta é partida de até 10 pessoas, 5 contra 5, em pc com teclado e mouse.

começou inspirado no counter-strike, mas a gente **não quer fazer um cs**. é pra ser um jogo único, bobo e brasileiro, com armas, mapas e humor próprios.

## o que a gente decidiu

| decisão | motivo |
|---|---|
| navegador | ninguém precisa instalar nada |
| typescript + vite | é uma linguagem só, e a vercel publica sem configurar nada |
| three.js | leve e bem documentado. uma engine completa ia ser peso à toa |
| colisão própria, sem engine de física | só tem caixa e rampa. o código fica pequeno, dá pra testar e roda igual em toda máquina |
| p2p, com um jogador de host | não tem servidor pra pagar nem cuidar |
| peerjs pra conectar | já vem com o servidor público que apresenta um jogador pro outro |
| vercel | só entrega os arquivos do site. a partida não passa por ela |
| armas com nome e desenho próprios | nada de copiar outro jogo. são montadas por código, sem arquivo de modelo |
| mata-mata ou eliminação, com arma livre | quem cria a sala escolhe modo, rounds, tempo e se troca de mapa. dinheiro só existe no casual |
| no casual tem dinheiro, loja e troca de lado na metade | pedido da dona: ser o mais completo, com economia de verdade. quem ataca nasce sempre no mesmo canto, e são os times que trocam, pra cada mapa ter um lado só de ataque. preços em `src/sim/prices.ts` |
| o jogo chama G.O.A.T | decisão da dona. só o final dos logins no banco continua com o nome antigo: trocar ia trancar todo mundo pra fora da conta |
| a cruz mostra a abertura real da mira | ela usa a mesma conta do tiro. o recuo também mexe a câmera, então a bala sai onde a cruz tá |
| automática esquenta e sobe | fuzil e submetralhadora tavam virando metralhadora. agora a mira sobe durante a rajada, e depois de 8 a 20 tiros seguidos a arma para um instante. quem atira de pouquinho não sente |
| o nextbot segue o rastro de quem persegue | mapa tem telhado, ilha e escada, e calcular caminho pra todos seria caro. por onde a pessoa passou, ele passa. sem rastro nem visão, atravessa a parede |
| cada mapa tem uma música, tocada direto do arquivo | baixar e abrir na memória gastaria uns 30 MB por música. só a do mapa aberto é baixada |
| pista de kart é uma curva, e não caixas | as caixas do jogo só andam reto. com a curva dá pra ter ladeira, viaduto e muro redondo, e pista nova é só uma lista de pontos. nada em volta tem colisão |
| quem dirige é o próprio jogador com um carro em volta | a posição do carro sai da posição da pessoa e do banco dela, então a previsão do convidado e a conferência do host são as mesmas de andar. carro andando não segura ninguém: ou atropela, ou passa |
| bots de verdade pra quem joga sozinho | dá pra treinar sem chamar ninguém. quem acha o caminho é o navcat: MIT, mantido e em javascript puro, então não precisa afrouxar a segurança do site. a decisão é nossa, porque cabe em poucos arquivos |
| texturas do Pixel Perfection | as geradas por código pareciam artificiais. essas são desenhadas à mão, combinam entre si e têm licença livre |
| interface cavalaria da resenha | pedido da dona: letras no estilo Comic Sans, Papyrus, Jokerman e Curlz, amarelo e brasa, título que entra girando. a bagunça fica nos enfeites, botão e formulário continuam claros |
| pixel art 16×16 em formas variadas | cara de minecraft, mas com arco, telhado, barril e quina cortada |
| movimento no jeito do cs 1.6 | a corrida normal vale 250 unidades, e atrito e aceleração seguem as proporções de lá |
| bhop fácil: segurar W e espaço acelera até 360 | testamos o do 1.6 puro, que exige acertar o tempo do pulo, e o grupo preferiu o fácil. antes ia até 384, com uma corrida 25% mais rápida |
| corrida com fôlego, ligada por ctrl ou X | foi a dona que pediu o ctrl. um toque liga e outro desliga, pra ele não ficar segurado junto do W (ctrl+W fecha a aba). agora dá pra trocar nas teclas |
| `keyboard.lock` só com o esc | assim o primeiro esc só pausa em tela cheia. pedir qualquer outra tecla desliga volume, brilho e atalhos no wayland |
| jogar sozinho é ser host de uma sala vazia | é um caminho só pras regras, então o que funciona sozinho funciona na sala |
| inimigos não mostram o nome nos modos de tiro; no kart, todos mostram | o nome no inimigo entrega a posição; no kart, os nomes ajudam a identificar quem está correndo |
| shader próprio em vez dos materiais do three | a luz já vem gravada na malha, e sobra quase nada por pixel |
| surf com controle mais forte que o ar comum | com a aceleração normal ninguém se segura na rampa, e aumentar em tudo ia estragar o tiroteio |
| mapa espelhado em 180° | os dois times jogam exatamente nas mesmas condições |
| foguete, granada e flecha existem só no host | o convidado vê com o atraso do ping. a exceção é o empurrão do próprio foguete, que ele calcula sozinho, senão o rocket jump sai atrasado |
| arma e boneco ficam na direita da tela | no meio eles tapavam o alvo. a arma só vem pro centro quando mira, com a alça acima dela, pra não tapar nada |
| em terceira pessoa a cruz fica parada e o tiro entorta | a câmera vê de outro lugar. mover a cruz pro ponto certo atrapalhava a mira, então `app.ts` acha o que tá debaixo dela e desvia só o tiro |
| de fora dos olhos, inimigo que o boneco não enxerga some | a câmera do alt passava da quina e dava pra espiar. `src/sight.ts` confere a linha dos olhos. vidro inteiro conta como parede |
| quem defende não recebe a posição da bombona | nem olhando a rede dá pra saber, até plantarem. na bandeira todo mundo vê as duas, pra partida não travar |
| no casual e na eliminação, quem entra ou troca de time no meio do round assiste | senão era só trocar de time pra ressuscitar |
| caixa pequena quebra, caixa grande não | dá pra saber só de olhar: o caixote é de ripa |
| tiro para no desenho da peça, e quem anda continua nas caixas | caixa invisível segurava bala do lado do pinheiro e da pedra. já andar no triângulo exato ia travar em cada quina |
| estado da partida sem reenvio e em binário | um pacote perdido segurava os seguintes, e isso aparecia como ping |
| só quebra o que não segura nada em cima | senão a comida da mesa ia ficar flutuando |
| toque ou mouse é decidido pelo ponteiro principal do aparelho | notebook com tela de toque continua no mouse. fica em `src/browser/device.ts` |
| no toque, a mira anda mais devagar em cima do inimigo | compensa o dedo contra o mouse sem mirar sozinha. não funciona através de parede e dá pra desligar |
| sensibilidade geral da mira vale pro mouse e pro toque | no celular, o ajuste extra de toque complementa a sensibilidade geral |
| opções de vídeo não passam do pc pro celular | o gráfico que roda num trava o outro. armas, bicho, mira e teclas passam |
| dia e noite pelo relógio do computador | cinco minutos cada. ninguém precisa mandar a hora, e ela só muda a imagem |
| a sombra não gira com o sol | ela é calculada uma vez por mapa. girar ia sair caro em placa fraca |
| comida e enfeite seguem o tema do mapa | orelhão, boteco, coxinha e guaraná só na favela |
| sons de morte só em sequência, embaralhados | começam na segunda morte sem morrer e não repetem até todos tocarem |
| bicho não muda o lugar de acertar | chifre e lã são só enfeite, senão escolher personagem virava vantagem |
| textura de 64 px pintada por script | mantém o desenho de 16 px e a licença, com mais detalhe do gráfico médio pra cima |
| modelos prontos do Kenney, sem textura | os montados com caixas ficavam feios. cada cor vira um quadradinho de uma paleta só, então não somam chamadas de desenho |
| só ovelhas e parentes como personagem | pedido da dona, pra tudo combinar. os 28 bonecos antigos saíram |
| ovelha low poly com a pincelada do mapa | cor lisa e contorno preto pareciam de outro jogo. a ovelha usa a textura do reboco tingida de roxo, com a mesma luz e a mesma névoa do cenário. a lã é feita de tufos, igual à copa das árvores |
| casas montadas com peças que se encaixam | parede, quina, cinta e telhado são peças separadas, com as mesmas texturas de antes. a quina é uma peça só, do chão ao telhado, e por isso não abre fresta |
| quadro só solta a imagem no gm_construção | pedido da dona, pra ser a graça daquele mapa. é o campo `haunted` do mapa |
| sol e lua revidam quando levam tiro, em todo mapa | easter egg pedido pela dona. o host decide, e a vingança vale pra quem atirou, até com a proteção de nascer |
| foto do perfil vira 128 px no navegador e mora no banco | o arquivo original e o lugar onde ele foi tirado nunca saem do computador, não precisa de outro serviço e não dá pra apontar pra imagem de fora. só amigo aceito vê |
| conquista é contada no navegador de cada um | o jogo roda no pc das pessoas, então quem quiser trapacear consegue. vale pela graça, e não dá vantagem nenhuma |
| qualquer um entra no banco vazio de um carro, até inimigo | fica mais engraçado, e conferir time ia exigir mandar mais coisa pela rede |
| bugiganga de usar em si mesmo age dentro de `stepCombat` | energético e refri mexem no corpo no mesmo tick no host e em quem joga, então não tem tranco. berrante, ralo e atalho são explosões, julgadas só no host |
| gm_construção é um desenho nosso | o mapa original tem dono. ficou a ideia de um gramado com um prédio e uma sala escura, com medidas, texturas e nome próprios |
| as imagens que passeiam não sabem desviar | andam por pontos marcados no mapa e correm em linha reta até onde viram a pessoa. é barato, e dobrar uma esquina funciona pra fugir |
| o pátio da vizinhança é um lugar inventado | a vila da tv tem dono: mapa, nomes e gravação da música não podiam entrar. a melodia é de beethoven, de 1809, e o arranjo é nosso |
| contas no supabase, só com nome e senha | é grátis e não tem servidor nosso. sem e-mail não tem o que vazar, mas também não tem como recuperar senha |

## o que a gente descartou

- **servidor do jogo na vercel:** ela aceita websocket, mas jogadores da mesma sala podem cair em instâncias diferentes, e a conexão fecha no limite de duração da função. pra segurar a partida ia precisar de um banco externo.
- **servidor em casa ou vps:** o ping ia ser mais estável e trapacear ia ser mais difícil, mas precisa de máquina ligada ou mensalidade. se o p2p decepcionar, é o próximo passo, já que as regras em `src/sim/` não dependem do navegador.

## o que a gente aceita

- se o host fecha a aba, a partida acaba.
- o host joga sem atraso, então tem uma vantagem pequena.
- o host consegue trapacear se quiser. entre amigos, tudo bem.
- em algumas redes a conexão direta falha. veja o `REDE.md`.
- em p2p dá pra descobrir o IP dos outros. na sala pública isso vale pra qualquer um que entrar, e a tela avisa.
