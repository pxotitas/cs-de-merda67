# carros e kart

os dois usam a mesma física, em `src/sim/wheels.ts`. quem dirige continua sendo um jogador normal, então a previsão do convidado e a conferência do host funcionam como no resto do jogo.

## carros dos mapas

toda peça `car` é um carro de verdade, com quatro lugares. o primeiro a entrar dirige, e os outros vão de carona.

- `src/sim/cabin.ts` tem as medidas de dentro de cada modelo e faz a conta entre o meio do carro e o banco. a posição de quem está dentro é a da pessoa, e não a do carro.
- `src/sim/carRide.ts` cuida de entrar, dirigir, ir de carona e sair. `wheels.ts` é a física que carro e kart dividem.
- atirar ou mirar põe o corpo pra fora da janela (`out`, em ticks). só sai tiro depois de `LEAN.ticks`.
- `src/sim/carHull.ts` acha onde a bala bateu: pneu, vidro, motor ou lata. o estrago vira bits em `Car.damage`. um pneu furado deixa lento e puxa pro lado, e dois param o carro. vidro segura um tiro e depois deixa passar. motor quebrado para tudo e solta fumaça.
- `src/combat/garage.ts` (só no host) conta o estrago, atropela, leva os caronas junto e devolve o carro inteiro pra vaga quando ele fica largado. pro tiro valer onde o atirador via, ele volta os carros no tempo junto com as pessoas.
- `src/render/carModel.ts` separa o vidro do modelo do Kenney, forra a lata por dentro e põe bancos. os números do carro ficam em `driveConfig.ts`.

## modo kart

| arquivo | o que faz |
|---|---|
| `src/sim/track.ts` | a curva: transforma a lista de pontos em chão, muro e distância da largada |
| `src/kart/circuit.ts` | monta o mapa a partir do traçado e espalha os enfeites |
| `src/kart/tracks/` | uma pista por arquivo |
| `src/kart/race.ts` | largada, voltas, colocação, caixas e quem rodou. só no host |
| `src/kart/items.ts` | os itens e a chance de cada um. quem tá atrás recebe coisa melhor |
| `src/kart/things.ts` | o que fica solto na pista: esterco, fardo, galinha e bombona |
| `src/kart/pilot.ts` | os bots |
| `src/racePresenter.ts`, `src/ui/raceHud.ts` | som e tela |

o volante não pula pra tecla: `PlayerState.wheel` persegue ela (`WHEEL`). virando muito em velocidade, a traseira solta sozinha (`looseGrip`), sem botão e sem turbo.

segurar o pulo numa curva derrapa, e soltar depois de um tempo dá turbo. os números ficam em `KART_HANDLING` e `KART_RULES`.

## pista nova

1. copie um arquivo de `src/kart/tracks/` e mude os `points`: `[x, z]` ou `[x, z, altura]`. ela fecha sozinha, e a largada fica no primeiro ponto. o desenho sai com o dobro do tamanho (`STRETCH`, em `src/kart/circuit.ts`), e as peças com lugar certo acompanham.
2. `pads`, `jumps` e `boxes` usam a fração da volta: 0 é a largada, 0.5 é o meio.
3. coloque a música em `public/music/<id>.mp3` e na tabela de `docs/CREDITOS.md`.
4. coloque na lista de `src/kart/tracks/index.ts`. as fotos do menu são `public/maps/<id>.webp` (1280x720) e `<id>-mini.webp` (320x180).
5. rode `npm test`: `tests/tracks.test.ts` confere curva fechada demais, trecho em cima de trecho, e se um bot completa a volta.
6. mudou traçado ou direção? aumente `PROTOCOL_VERSION`.
