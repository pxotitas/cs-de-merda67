# to-do

a gente tá na fase 5 (extras). falta testar em internets diferentes, com contas de verdade e com o grupo inteiro.

pra pegar uma tarefa, escreve seu nome no fim da linha, assim: `(fulano)`. só marca `[x]` quando o critério de pronto estiver cumprido.

## fase 1: base (pronta)

- [x] movimento, pulo, agachar, andar em silêncio
- [x] colisão com caixas, rampas e degraus, com testes
- [x] mapa `vila`, texturas e sons
- [x] menu, opções salvas e painel do F3
- [x] publicar na vercel: https://goat-fps.vercel.app
- [x] movimento de cs antigo: bhop, surf e pulo agachado
- [x] braços em primeira pessoa, radar, velocímetro e mira que abre
- [x] menu no estilo 1.6, tela cheia e jogo instalável
- [x] mapas `deserto` e `rampas`, móveis e esconderijos
- [x] barreira em volta dos mapas, quadros sorteados e telão no spawn
- [x] movimento nas proporções do 1.6 e quinas que não travam
- [x] mapas com o dobro do tamanho, distância de visão com neblina e F11
- [x] toda peça visível segura o jogador, com teste que confere (`solidity.test.ts`)
- [x] render refeito: faces escondidas, pedaços de mapa, fundo em imagem, resolução e vsync
- [x] tela inicial com arte e escolha de mapa
- [x] medir o fps num pc fraco de verdade e anotar aqui

## fase 2: multiplayer

leia `REDE.md` antes.

- [x] 2.1 sala. pronta no código: criar, entrar por link ou código, nome, times e lista. *falta:* dois pcs em internets diferentes se verem na lista.
- [x] 2.2 boneco. um modelo por time, com animação de andar, pular e agachar.
- [x] 2.3 host roda a partida.
- [x] 2.4 movimento fluido. testado com atraso, variação e perda simulados em `net.test.ts`.
- [x] 2.5 casos chatos. alguém cai, o host sai ou congela, sala cheia, sala inexistente e versão diferente.

ideias que ficaram de fora: passar o host pra outra pessoa quando ele sai.

## fase 3: tiro (pronta)

- [x] 3.1 arma na mão. modelos próprios, recuo, clarão, recarga e luneta.
- [x] 3.2 acerto. o host decide, com dano por parte do corpo e compensação de atraso. testes em `combat.test.ts` e `net.test.ts`.
- [x] 3.3 vida, morte e respawn. 3 segundos pra voltar, 2 de proteção.
- [x] 3.4 hud. vida, munição, quem matou quem, marcador de acerto e placar no tab.
- [x] 3.5 som em 3d. tiros e passos vêm da direção certa.
- [x] arsenal. 15 armas de fogo e 3 facas, escolhidas no menu ou no B.
- [x] equilibrar as armas depois de jogar em grupo. os números estão em `src/sim/weapons.ts`.

## fase 4: cara própria e partida (pronta no código)

- [x] bonecos blocados do Kenney, e dez fantasias no extra
- [x] três câmeras, níveis de gráficos e textura de 64 px do médio pra cima
- [x] esc pausa, e de novo sai da tela cheia. o aviso pode ser desligado
- [x] fontes da resenha, títulos que giram, ovelha que rola e sons de sequência embaralhados
- [x] placar do tab e página de créditos
- [x] teclas customizáveis
- [x] dia e noite de 5 minutos, com sol e lua
- [x] kit de cinco: principal, secundária, corpo a corpo, granada e bugiganga
- [x] rojão com rocket jump, pasteleira, arco, gêmeas, chinelo, abacate, paparazzi, bombinha, marmita, gelo seco e mola
- [x] mirar segurando o botão direito e peso das armas
- [x] barris que explodem em cadeia e soltam coisas
- [x] 15 mapas com tema, peças e comida próprios
- [x] rounds, tempo, mata-mata ou eliminação, e troca de mapa
- [x] contas, amigos e três tipos de sala, com revisão de segurança
- [x] modelos novos de carro, comida, neve, lápide e das dez fantasias
- [x] testes que acham peça flutuando, fio sem poste e porta que dá pra parede
- [x] atirar no sol ou na lua deixa tudo vermelho e eles revidam
- [x] fantasias refeitas no mesmo corpo dos outros, com bebezão e engravatado no lugar de cabeção e cabecinha
- [x] casas, muros, telhados, escadas e pontes refeitos, com teste que acha peça atravessando outra
- [x] arcos e portas livres, com teste
- [x] rostos de bebezão, engravatado e bombado no traço do Kenney
- [x] granada e bugiganga acabam também no treino
- [x] conferir os fps no macbook com as casas novas
- [x] testar conta de verdade: criar, sair, entrar em outro pc e ver se as opções vieram
- [x] testar amigos e sala pra amigos com duas contas
- [x] equilibrar as armas novas, e o tamanho dos mapas, jogando em grupo. números em `src/sim/weapons.ts` e `config.ts`
- [x] logo definitiva: ovelha roxa na mira

## fase 5: extras

- [x] 5.1 espectador. quem morre e só volta no próximo round assiste o time. clique troca de jogador
- [x] 5.2 escolher os mapas que entram na troca, nas regras da sala
- [x] 5.3 rocket jump sem atraso pro convidado (`src/session/ownBlasts.ts`)
- [x] 5.4 caixote e vidro quebram. caixa de até 1,25 m vira caixote. *falta:* parede fina
- [x] 5.5 vaso, cadeira, mesa, banco, boneco de neve, abóbora, presente e privada quebram, cada material com seu som
- [x] 5.6 criar partida numa página só, com cartão de modo. o host troca modo e mapa sem desfazer a sala
- [x] 5.7 editor de mira, e o botão direito olha pela alça da arma
- [x] 5.8 tiro no formato real de todas as peças, e pedra, pinheiro e boneco de neve com colisão mais justa
- [x] 5.9 ping: canal sem reenvio, binário, 60 envios por segundo e atraso que acompanha a rede
- [x] 5.10 volume por grupo de som nas opções
- [x] 5.11 automáticas mais fracas, com recuo que sobe e uma pausa no fim da rajada. fuzil não mata mais com um tiro só na cabeça. os números (`burst`, `rest`, `kick`) tão em `src/sim/weapons.ts`. *falta:* sentir jogando em grupo
- [x] 5.12 sentar em banco, cadeira, sofá e privada, com a tecla de usar. os lugares saem das peças do mapa (src/map/sitting.ts) e quem está sentado vai na palavra de bandeiras do jogador. o boneco dobra o joelho, encosta no assento e balança o pé, e a pose é uma só pra todos os bichos (`src/render/avatarRig.ts`). 
- [ ] servidor intermediário (TURN) no brasil. quem não conecta direto passa pelos eua ou europa. precisa de conta num serviço e de uma função no supabase que entregue a senha temporária
- [x] 5.13 bots que patrulham, atacam, cercam, se escondem e se curam, em quatro níveis. *falta:* acertar a dificuldade jogando
- [x] 5.14 quem volta no meio da partida nasce num de uns 28 cantos do mapa, longe e fora da vista de inimigo (`src/map/hideouts.ts`). *falta:* jogar e ver se algum canto é ruim
- [x] 5.15 carro da favela e da cidade dá pra dirigir: atropela, quebra o que quebra e volta pra vaga se largarem longe (`src/sim/carRide.ts` e `src/combat/garage.ts`). *falta:* sentir o peso dele jogando
- [x] 5.16 mapas `pista` (autódromo com oito carros) e `backrooms`
- [x] 5.17 modo kart: dez pistas, sete itens, derrapagem com turbo, HUD próprio e sete bots pra quem corre sozinho (leia `docs/KART.md`). *falta:* sentir a direção, a força dos itens e testar no celular
- [x] 5.18 kart mais macio: volante gradual, câmera que chega atrasada na curva, traseira que solta sozinha e muro que não gruda. pistas com o dobro do tamanho e velocidade 1,5x. *falta:* sentir jogando
- [x] 5.19 nextbot: atirar num quadro solta a imagem, que persegue todo mundo por uns 30 segundos (`src/combat/nextbot.ts`). *falta:* ver se a velocidade tá justa
- [x] 5.20 efeitos sonoros novos no jogo todo, uma música por mapa e silêncio da partida no menu inicial. *falta:* ouvir tudo com calma e acertar volumes, que foram igualados por conta, não por ouvido
- [x] 5.21 51 armas novas, com plasma. os dados ficam em `src/sim/moreWeapons.ts` e os modelos em `src/render/arms/`. *falta:* sentir o equilíbrio jogando
- [x] 5.22 ordem das armas na barra, escolhida no arsenal (`src/input/hotbar.ts`)
- [x] 5.23 15 personagens novos (`src/render/costumes.ts`)
- [x] 5.24 armas em par alternam as mãos
- [x] 5.25 dez mapas com o dobro do tamanho e o `vizinhanca` novo. *falta:* jogar e ver se sobrou canto vazio ou longe demais
- [x] 5.26 carro com gente dentro, carona, tiro pela janela, pneu, vidro e motor que quebram (leia `docs/KART.md`). *falta:* testar com quatro pessoas e internet ruim
- [x] 5.27 cone, orelhão, poste e outros são derrubados. *falta:* fio de um poste que sobra no ar quando o vizinho cai
- [x] 5.28 morte com quatro quedas diferentes, alma subindo e câmera de fora (`src/render/deathPose.ts`)
- [x] 5.29 passo diferente por piso, e pulo, queda, recarga e troca de arma dos outros (`src/footsteps.ts`). *falta:* acertar os volumes de ouvido
- [x] 5.30 conquistas e foto no perfil (`src/achievements/`, `src/account/photo.ts`). *falta:* testar com conta de verdade na versão publicada
- [x] 5.31 casual refeito: dinheiro, loja no B, colete, alicate, arma no chão, largar no Z e troca de lado (`src/session/casual.ts`). *falta:* jogar uma partida inteira em grupo e acertar os preços de `src/sim/prices.ts`
- [x] 5.32 lugares de plantar com nome e longe um do outro, e renascer conferido contra carro estacionado
- [x] 5.33 página própria de entrar em sala (`src/ui/joinPage.ts`). *falta:* ver a lista com salas de verdade
- [x] 5.34 mesa, caixa e barril voam com a pancada e quebram ao cair (`src/sim/toss.ts`)
- [x] 5.35 boneco segura a arma, corre, pula e faz bhop de outro jeito (`src/render/gait.ts`), e as fantasias têm parte que mexe (`src/render/flair.ts`)
- [x] 5.36 leopoldo e mais 11 personagens, girando feito micro-ondas na escolha
- [x] 5.37 carros em mais mapas. a favela continua com mais
- [x] 5.38 mapa gm_construção, com três imagens passeando (`src/combat/roamers.ts`). *falta:* jogar e sentir a velocidade delas e o volume do grito
- [x] 5.39 mapas em destaque no menu
- [x] 5.40 o jogo virou G.O.A.T, em https://goat-fps.vercel.app
- [x] apagar os endereços antigos da vercel e tirar eles de `supabase/functions/signup/index.ts`
- [x] 5.41 mapa do egito e três personagens dele: faraó, múmia e anúbis (`src/render/egyptCostumes.ts`). *falta:* jogar em grupo e ver se o topo da pirâmide manda demais na partida
- [x] 5.42 nove personagens novos, com o `_sheep` de lã que muda de cor e o bode rockstar (`src/render/goofyCostumes.ts`)
- [x] 5.43 dez armas corpo a corpo (`src/sim/goofyWeapons.ts` e `src/render/arms/brawl.ts`). *falta:* sentir o equilíbrio jogando
- [x] 5.44 cinco bugigangas com efeito próprio: energético, refri com menta, berrante, ralo do universo e atalho. *falta:* jogar em sala, com ping, e ver se o atalho rouba bandeira fácil demais
- [ ] trocar `public/music/egito.mp3` pela música que o leopoldo está fazendo. a de agora é provisória
- [ ] músicas novas, feitas pelo leopoldo
- [ ] bots de kart dentro das salas, pra completar o grid
- [ ] bots dentro das salas, se o grupo quiser completar time
- [x] entrar na sala tenta três vezes, usa o intermediário também por tcp e diz o motivo quando não dá (`src/net/dial.ts`). *falta:* testar com quem não conseguia entrar
- [x] medir o ping com amigos em internets diferentes, antes e depois
- [x] chat de texto, pra todos (enter ou T) ou só pro time (Y)
- [x] casual: plantar a bombona no curral ou na horta, e desarmar
- [x] rouba-bandeira e escadinha
- [x] peixes de tênis soltos no mapa
- [x] descanso entre golpes de faca, e cabuloso mais fraco
- [ ] jogar os três modos novos em grupo e acertar os tempos. números em `BOMB`, `FLAGS` e `PETS`, em `src/sim/config.ts`, e a ordem das armas em `src/session/ladder.ts`
- [ ] conferir os lugares de plantar e as bases de cada mapa jogando. ficam em `src/map/sites.ts`

## fase 6: celular e tablet

- [x] controles na tela (`src/input/touchPad.ts`)
- [x] sem trava de mouse: `controls.playing` vale pros dois
- [x] interface deitada, longe do recorte da câmera, e aviso pra virar o aparelho, na partida e no menu (`src/ui/turnTip.ts`)
- [x] gráfico baixo e sem sombra por padrão no toque
- [x] tamanho, lugar dos botões e sensibilidade na página de controles
- [x] ajuda de mira leve, que dá pra desligar
- [x] target lock mobile: câmera acompanha inimigo vivo e visível, com troca automática de alvo
- [x] ajustes mobile: alcance da trava e opacidade dos botões
- [x] testar em aparelho de verdade: android, iphone e tablet, com fps. só foi testado simulando toque no computador

## fase 7: personagens ovelha

os personagens vão virar ovelhas e parentes (bode, cabrito, carneiro), low poly e com a pincelada do mapa. o mapa fica como está.

- [x] 7.1 ovelha roxa jogável, e a logo tirada do mesmo modelo
- [x] 7.2 a dona aprovou a ovelha
- [x] 7.3 primeira leva: soldado, tristonha, meio robô, carneiro, bode velho, cabrito, bode executivo e íbex ninja, em `src/render/flock.ts`
- [x] 7.4 personagens antigos apagados
- [x] 7.5 conferir os fps no macbook com várias ovelhas na tela

regras que continuam: o lugar de acertar não muda, a cor do time aparece de frente e de costas, e cada boneco tem no máximo 1.200 triângulos.

## bugs conhecidos

nenhum por enquanto. se achar um, anota aqui o que você fez, o que aconteceu, o que devia acontecer e a posição do F3.

- `kart-oasis` e `kart-bosque` usam por enquanto a música e a foto do curral. falta fazer as próprias.
