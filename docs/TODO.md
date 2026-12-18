# To-do

**Fase atual: 4 (regras de CS).** Das fases 2 e 3 só falta testar em internets diferentes.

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

## Pedidos em andamento (antes da fase 4)

- [x] Árvores no chão e morros mais perto, fora do muro
- [ ] Bonecos blocados do Kenney, com personagem à escolha
- [ ] Alt troca a câmera: primeira, segunda e terceira pessoa
- [ ] Níveis de gráficos
- [ ] Esc pausa, e Esc duas vezes sai da tela cheia, com aviso no canto
- [ ] Nome novo (shitty fps shooter), fontes novas e HUD inspirado em Aviãozinho do Tráfico 3
- [ ] Animações e sons no menu e no HUD, e placar do Tab mais completo
- [ ] Elementos brasileiros nos mapas
- [ ] Página de créditos
- [ ] Contas com nome e senha, com as configurações salvas nelas
- [ ] Sistema de amigos, e salas públicas, privadas e só pra amigos
- [ ] Revisão de segurança de tudo isso

## Fase 4: regras de CS

- [ ] **4.1 Rounds.** Sem respawn, tempo limite, vitória e troca de lado.
- [ ] **4.2 Dinheiro e compra de armas.**
- [ ] **4.3 Espectador** depois de morrer.

## Celular e tablet

Hoje o jogo só funciona com teclado e mouse.

- [ ] **Controles na tela.** Alavanca pra andar, arrastar pra mirar, e botões de atirar, mirar, pular, agachar, correr, recarregar e trocar de arma. *Pronto quando:* dá pra matar um boneco de treino só com os polegares.
- [ ] **Sem trava de mouse.** `app.ts` usa a trava pra saber se a pessoa está jogando. No toque precisa de outro sinal.
- [ ] **Interface.** Menu e HUD que cabem em tela pequena deitada, com botões de pelo menos 44 px e longe do recorte da câmera. Aviso pra virar o aparelho.
- [ ] **Desempenho.** Nível de gráficos mais baixo por padrão, e teste num celular de entrada.
- [ ] **Tamanho e posição dos botões** nas opções.
- [ ] **Equilíbrio.** Decidir se quem joga no toque ganha ajuda de mira contra quem usa mouse.

## Fase 5: extras

- [ ] Bomba: plantar e desarmar
- [ ] Granada, fumaça e flash
- [ ] Skins idiotas
- [ ] Chat de texto

## Bugs conhecidos

Nenhum em aberto. Anote aqui com: o que fez, o que aconteceu, o que devia acontecer e a posição do F3.
