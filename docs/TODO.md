# To-do

**Fase atual: 5 (extras).** Falta testar em internets diferentes, com contas de verdade e com o grupo inteiro.

Pra pegar uma tarefa, escreva seu nome no fim da linha, assim: `(fulano)`. Marque `[x]` só quando o critério de pronto estiver cumprido.

## Fase 1: base (pronta)

- [x] Movimento, pulo, agachar, andar em silêncio
- [x] Colisão com caixas, rampas e degraus, com testes
- [x] Mapa `vila`, texturas e sons
- [x] Menu, opções salvas e painel do F3
- [x] Publicar na Vercel: https://shitty-fps.vercel.app
- [x] Movimento de CS antigo: bhop, surf e pulo agachado
- [x] Braços em primeira pessoa, radar, velocímetro e mira que abre
- [x] Menu no estilo 1.6, tela cheia e jogo instalável
- [x] Mapas `deserto` e `rampas`, móveis e esconderijos
- [x] Barreira em volta dos mapas, quadros sorteados e telão no spawn
- [x] Movimento nas proporções do 1.6 e quinas que não travam
- [x] Mapas com o dobro do tamanho, distância de visão com neblina e F11
- [x] Toda peça visível segura o jogador, com teste que confere (`solidity.test.ts`)
- [x] Render refeito: faces escondidas, pedaços de mapa, fundo em imagem, resolução e vsync
- [x] Tela inicial com arte e escolha de mapa
- [ ] Medir o fps num PC fraco de verdade e anotar aqui

## Fase 2: multiplayer

Leia `REDE.md` antes.

- [ ] **2.1 Sala.** Pronta no código: criar, entrar por link ou código, nome, times e lista. *Falta:* dois PCs em internets diferentes se verem na lista.
- [x] **2.2 Boneco.** Um modelo por time, com animação de andar, pular e agachar.
- [x] **2.3 Host roda a partida.**
- [x] **2.4 Movimento fluido.** Testado com atraso, variação e perda simulados em `net.test.ts`.
- [x] **2.5 Casos chatos.** Alguém cai, o host sai ou congela, sala cheia, sala inexistente e versão diferente.

Ideias que ficaram de fora: passar o host pra outra pessoa quando ele sai.

## Fase 3: tiro (pronta)

- [x] **3.1 Arma na mão.** Modelos próprios, recuo, clarão, recarga e luneta.
- [x] **3.2 Acerto.** O host decide, com dano por parte do corpo e compensação de atraso. Testes em `combat.test.ts` e `net.test.ts`.
- [x] **3.3 Vida, morte e respawn.** 3 segundos pra voltar, 2 de proteção.
- [x] **3.4 HUD.** Vida, munição, quem matou quem, marcador de acerto e placar no Tab.
- [x] **3.5 Som em 3D.** Tiros e passos vêm da direção certa.
- [x] **Arsenal.** 15 armas de fogo e 3 facas, escolhidas no menu ou no B.
- [ ] Equilibrar as armas depois de jogar em grupo. Os números estão em `src/sim/weapons.ts`.

## Fase 4: cara própria e partida (pronta no código)

- [x] Bonecos blocados do Kenney, e dez fantasias no extra
- [x] Três câmeras, níveis de gráficos e textura de 64 px do médio pra cima
- [x] Esc pausa, e de novo sai da tela cheia. O aviso pode ser desligado
- [x] Fontes da resenha, títulos que giram, ovelha que rola e sons de sequência embaralhados
- [x] Placar do Tab e página de créditos
- [x] Teclas customizáveis
- [x] Dia e noite de 5 minutos, com sol e lua
- [x] Kit de cinco: principal, secundária, corpo a corpo, granada e bugiganga
- [x] Rojão com rocket jump, pasteleira, arco, gêmeas, chinelo, abacate, paparazzi, bombinha, marmita, gelo seco e mola
- [x] Mirar segurando o botão direito e peso das armas
- [x] Barris que explodem em cadeia e soltam coisas
- [x] 15 mapas com tema, peças e comida próprios
- [x] Rounds, tempo, mata-mata ou eliminação, e troca de mapa
- [x] Contas, amigos e três tipos de sala, com revisão de segurança
- [x] Modelos novos de carro, comida, neve, lápide e das dez fantasias
- [x] Testes que acham peça flutuando, fio sem poste e porta que dá pra parede
- [x] Atirar no sol ou na lua deixa tudo vermelho e eles revidam
- [x] Fantasias refeitas no mesmo corpo dos outros, com bebezão e engravatado no lugar de cabeção e cabecinha
- [x] Casas, muros, telhados, escadas e pontes refeitos, com teste que acha peça atravessando outra
- [x] Arcos e portas livres, com teste
- [x] Rostos de bebezão, engravatado e bombado no traço do Kenney
- [x] Granada e bugiganga acabam também no treino
- [ ] Conferir os fps no MacBook com as casas novas
- [ ] **Testar conta de verdade:** criar, sair, entrar em outro PC e ver se as opções vieram
- [ ] **Testar amigos e sala pra amigos** com duas contas
- [ ] **Equilibrar** as armas novas, e o tamanho dos mapas, jogando em grupo. Números em `src/sim/weapons.ts` e `config.ts`
- [x] Logo definitiva: ovelha de capacete na mira

## Fase 5: extras

- [ ] **5.1 Espectador** depois de morrer na eliminação. Hoje a câmera fica no chão
- [ ] **5.2 Escolher os mapas** que entram na troca. Hoje é sorteio entre todos
- [ ] **5.3 Rocket jump sem atraso pro convidado**, prevendo o próprio foguete
- [ ] **5.4 Mais coisa quebrável:** caixote, vidro e parede fina
- [ ] Dinheiro e compra de armas, se o grupo quiser
- [ ] Objetivo no mapa, tipo plantar e desarmar, só que nosso
- [ ] Chat de texto

## Fase 6: Celular e tablet

- [ ] **Controles na tela.** Alavanca pra andar, arrastar pra mirar, e botões de atirar, mirar, pular, agachar, correr, recarregar e trocar de arma. *Pronto quando:* dá pra matar um boneco de treino só com os polegares.
- [ ] **Sem trava de mouse.** `app.ts` usa a trava pra saber se a pessoa está jogando. No toque precisa de outro sinal.
- [ ] **Interface.** Menu e HUD que cabem em tela pequena deitada, com botões de pelo menos 44 px e longe do recorte da câmera. Aviso pra virar o aparelho.
- [ ] **Desempenho.** Nível de gráficos mais baixo por padrão, e teste num celular de entrada.
- [ ] **Tamanho e posição dos botões** nas opções.
- [ ] **Equilíbrio.** Decidir se quem joga no toque ganha ajuda de mira contra quem usa mouse.

## Fase 7: update de visual (em planejamento)

A dona quer todo asset no nível da ovelha da logo: facetas, cor chapada, silhueta forte e cara com personalidade. Nada começa antes de ela aprovar a direção.

- [ ] **7.1 Boneco piloto.** A ovelha da logo como personagem jogável. *Pronto quando:* a dona aprovar andando, atirando e agachada, e o fps no MacBook não cair.
- [ ] **7.2 Base dos humanos.** Corpo, rosto e mãos novos, com peças de cabelo, roupa e chapéu pra montar cada um.
- [ ] **7.3 Os outros 27 personagens,** em levas.
- [ ] **7.4 Armas,** na mão e no chão.
- [ ] **7.5 Objetos e construções,** um mapa por vez.

Regras que continuam: o lugar de acertar não muda, e cada jogador segue custando quatro desenhos. Teto por boneco: uns 1.200 triângulos (hoje são uns 850).

## Bugs conhecidos

Nenhum em aberto. Anote aqui com: o que fez, o que aconteceu, o que devia acontecer e a posição do F3.
