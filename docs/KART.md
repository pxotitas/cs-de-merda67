# carros e kart

os dois usam a mesma direção, em `src/sim/drive.ts`. quem dirige continua sendo um jogador normal: a posição do carro é a da pessoa, então a previsão do convidado e a conferência do host funcionam como no resto do jogo.

## carros dos mapas

- toda peça `car` que não segura nada em cima dá pra dirigir. tecla de usar entra e sai, pular é o freio de mão.
- `src/combat/garage.ts` (só no host) cuida de quem dirige, de atropelar e de levar o carro de volta pra vaga.
- amigo atropelado voa, mas não perde vida. vaso, caixote e cadeira quebram na hora.
- velocidade, curva e freio: `CAR_HANDLING`, em `src/sim/driveConfig.ts`.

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
