# To-do

**Fase atual: 2 (multiplayer).** Faça as fases em ordem. Dentro de uma fase, a ordem da lista é a sugerida.

Pra pegar uma tarefa, escreva seu nome no fim da linha, assim: `(fulano)`. Marque `[x]` só quando o critério de pronto estiver cumprido.

## Fase 1: base (pronta)

- [x] Movimento, pulo, agachar, andar em silêncio
- [x] Colisão com caixas, rampas e degraus, com testes
- [x] Mapa `vila`, texturas e sons
- [x] Menu, opções salvas e painel do F3
- [x] Publicar na Vercel: https://cs-do-claude.vercel.app
- [x] Movimento de CS antigo: bhop, surf e pulo agachado
- [x] Braços em primeira pessoa, radar, velocímetro e mira que abre
- [x] Menu no estilo 1.6, tela cheia e jogo instalável
- [x] Mapas `deserto` e `rampas`, móveis e esconderijos
- [x] Barreira em volta dos mapas, quadros sorteados e telão no spawn
- [x] Bhop que acelera, controle no ar e quinas que não travam
- [x] Render refeito: faces escondidas, pedaços de mapa, fundo em imagem, resolução e vsync
- [x] Tela inicial com arte e escolha de mapa
- [ ] Medir o fps num PC fraco de verdade e anotar aqui

## Fase 2: multiplayer

Leia `REDE.md` antes.

- [ ] **2.1 Sala.** Criar sala, entrar por link, escolher nome, ver lista de quem está. *Pronto quando:* dois PCs em internets diferentes se veem na lista.
- [ ] **2.2 Boneco.** Modelo em pixel art com formas variadas, cor do time, animação de andar, pular e agachar. Pode ser feito em paralelo com 2.1. *Pronto quando:* dá pra distinguir os times de longe.
- [ ] **2.3 Host roda a partida.** Entradas chegam, o host simula, snapshots voltam. *Pronto quando:* os jogadores se veem andando.
- [ ] **2.4 Movimento fluido.** Previsão do próprio jogador e interpolação dos outros. *Pronto quando:* com 100 ms de atraso simulado, seu jogador responde na hora e os outros não tremem.
- [ ] **2.5 Casos chatos.** Alguém cai, o host sai, sala cheia, host minimizado, versão diferente. *Pronto quando:* cada caso mostra uma mensagem clara.

## Fase 3: tiro

Sons prontos em `public/sounds`: `shot`, `shot_auto`, `weapon_change`, `hit`, `death`.

- [ ] **3.1 Arma na mão.** Modelo, recuo, clarão e recarga.
- [ ] **3.2 Acerto.** O host decide, com dano maior na cabeça e compensação de atraso. *Pronto quando:* há testes de raio contra parede e jogador.
- [ ] **3.3 Vida, morte e respawn.**
- [ ] **3.4 HUD.** Vida, munição, quem matou quem e placar no Tab.
- [ ] **3.5 Som em 3D.** Tiros e passos dos outros vêm da direção certa.

## Fase 4: regras de CS

- [ ] **4.1 Rounds.** Sem respawn, tempo limite, vitória e troca de lado.
- [ ] **4.2 Dinheiro e compra de armas.**
- [ ] **4.3 Armas:** faca, pistola, submetralhadora, fuzil, escopeta e sniper.
- [ ] **4.4 Espectador** depois de morrer.

## Fase 5: extras

- [ ] Bomba: plantar e desarmar
- [ ] Granada, fumaça e flash
- [ ] Skins idiotas
- [ ] Chat de texto

## Bugs conhecidos

Nenhum em aberto. Anote aqui com: o que fez, o que aconteceu, o que devia acontecer e a posição do F3.
