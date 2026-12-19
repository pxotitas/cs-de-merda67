# bots

aparecem quando você joga sozinho: quatro no time vermelho. a dificuldade fica em opções, "bots de quando joga sozinho", e trocar vale na hora. `parado` são os bonecos de treino de antes, que não atiram.

## como funciona

um bot é uma cadeira normal no `HostSession`, só que as teclas vêm do código. ele anda, atira e recarrega pelas mesmas regras de todo mundo, então não tem como roubar: só sabe o que viu, ouviu ou um colega contou.

| arquivo | o que faz |
|---|---|
| `src/bots/bot.ts` | decide o que fazer e aperta as teclas: ronda, briga, caça, cerco, esconde e come |
| `src/bots/memory.ts` | olhos, ouvidos e lembrança de onde a pessoa tava |
| `src/bots/senses.ts` | linha de visão, com parede, fumaça e ângulo |
| `src/bots/places.ts` | escolhe esconderijo, flanco, ronda e comida |
| `src/bots/pilot.ts` | segue o caminho, freia em quina fechada e pula se travar |
| `src/bots/aim.ts` | a mão: tempo de virar, susto e tremida |
| `src/bots/arms.ts` | armas de cada um, distância boa e ângulo da granada |
| `src/bots/squad.ts` | o que o time sabe junto: barulho, fumaça e quem tá indo pra cima |
| `src/bots/navmesh*.ts`, `navigator.ts` | por onde dá pra andar, com o [navcat](https://github.com/isaac-mason/navcat) (MIT) |

a malha de caminhos sai das caixas do mapa, num worker, quando alguém começa a jogar sozinho. mapa novo não precisa de nada: `tests/bots.test.ts` confere se os dois lados se ligam.

## pra mexer

- dificuldade: `src/bots/skills.ts`. os que mais mudam o jogo são `reaction`, `error` e `pushers` (quantos vão pra cima ao mesmo tempo).
- audição, memória e esconderijo: `src/bots/config.ts`.
- só usam arma que acerta na hora. rojão e arco pedem outro jeito de mirar.
- o worker precisa do `worker-src 'self'` no `vercel.json`.
