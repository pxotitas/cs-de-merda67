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
- [x] Logo definitiva: ovelha roxa na mira

## Fase 5: extras

- [x] **5.1 Espectador.** Quem morre e só volta no próximo round assiste o time. Clique troca de jogador
- [x] **5.2 Escolher os mapas** que entram na troca, nas regras da sala
- [x] **5.3 Rocket jump sem atraso pro convidado** (`src/session/ownBlasts.ts`)
- [x] **5.4 Caixote e vidro quebram.** Caixa de até 1,25 m vira caixote. *Falta:* parede fina
- [x] **5.5 Vaso, cadeira, mesa, banco, boneco de neve, abóbora, presente e privada quebram,** cada material com seu som
- [x] **5.6 Criar partida** numa página só, com cartão de modo. O host troca modo e mapa sem desfazer a sala
- [x] **5.7 Editor de mira,** e o botão direito olha pela alça da arma
- [x] **5.8 Tiro no formato real** de todas as peças, e pedra, pinheiro e boneco de neve com colisão mais justa
- [x] **5.9 Ping:** canal sem reenvio, binário, 60 envios por segundo e atraso que acompanha a rede
- [x] **5.10 Volume por grupo de som** nas opções
- [ ] **Servidor intermediário (TURN) no Brasil.** Quem não conecta direto passa pelos EUA ou Europa. Precisa de conta num serviço e de uma função no Supabase que entregue a senha temporária
- [ ] **Medir o ping com amigos** em internets diferentes, antes e depois
- [ ] Ouvir os sons de quebrar e acertar o volume
- [x] **Chat de texto,** pra todos (Enter ou T) ou só pro time (Y)
- [x] **Casual:** plantar a bombona no curral ou na horta, e desarmar
- [x] **Rouba-bandeira** e **escadinha**
- [x] **Peixes de tênis** soltos no mapa
- [x] Descanso entre golpes de faca, e cabuloso mais fraco
- [ ] **Jogar os três modos novos em grupo** e acertar os tempos. Números em `BOMB`, `FLAGS` e `PETS`, em `src/sim/config.ts`, e a ordem das armas em `src/session/ladder.ts`
- [ ] **Conferir os lugares de plantar e as bases** de cada mapa jogando. Ficam em `src/map/sites.ts`
- [ ] Dinheiro e compra de armas, se o grupo quiser

## Fase 6: Celular e tablet

- [x] **Controles na tela** (`src/input/touchPad.ts`)
- [x] **Sem trava de mouse:** `controls.playing` vale pros dois
- [x] **Interface** deitada, longe do recorte da câmera, e aviso pra virar o aparelho
- [x] **Gráfico baixo e sem sombra** por padrão no toque
- [x] **Tamanho, lugar dos botões e sensibilidade** na página de controles
- [x] **Ajuda de mira leve,** que dá pra desligar
- [ ] **Testar em aparelho de verdade:** Android, iPhone e tablet, com fps. Só foi testado simulando toque no computador

## Fase 7: personagens ovelha

Os personagens vão virar ovelhas e parentes (bode, cabrito, carneiro), low poly e com a pincelada do mapa. O mapa fica como está.

- [x] **7.1 Ovelha roxa jogável,** e a logo tirada do mesmo modelo
- [x] **7.2 A dona aprovou** a ovelha
- [x] **7.3 Primeira leva:** soldado, tristonha, meio robô, carneiro, bode velho, cabrito, bode executivo e íbex ninja, em `src/render/flock.ts`
- [x] **7.4 Personagens antigos apagados**
- [ ] **7.5 Conferir os fps** no MacBook com várias ovelhas na tela

Regras que continuam: o lugar de acertar não muda, a cor do time aparece de frente e de costas, e cada boneco tem no máximo 1.200 triângulos.

## Bugs conhecidos

Nenhum em aberto. Anote aqui com: o que fez, o que aconteceu, o que devia acontecer e a posição do F3.
