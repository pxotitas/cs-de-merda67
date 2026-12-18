<img src="public/ui/logo.webp" width="160" alt="Logo: ovelha roxa low poly de lenço vermelho, dentro de uma mira amarela" />

# shitty fps shooter

Joguinho de tiro 3D que roda no navegador, feito pra jogar com os amigos. Visual de pixel art em formas variadas, sem instalar nada.

![Tiroteio no mapa favela](public/maps/capa.jpg)

| | |
|---|---|
| ![Tiroteio na neve](public/maps/neve.webp) | ![Tiroteio no estádio](public/maps/estadio.webp) |
| ![Tiroteio na cidade](public/maps/cidade.webp) | ![Tiroteio nas torres](public/maps/torres.webp) |

**Jogar:** https://shitty-fps.vercel.app

**Estado atual:** partidas em times com até 10 pessoas, em 15 mapas. Cinco modos, com rounds, tempo e troca de mapa configuráveis. Um kit de cinco coisas por pessoa: arma principal, secundária, corpo a corpo, granada e bugiganga. O que falta está em [docs/TODO.md](docs/TODO.md).

## Jogar com os amigos

1. Uma pessoa escreve o nome, clica em **criar partida** e escolhe modo, mapa, rounds e quem entra.
2. Ela clica em **copiar convite** e manda o link pro grupo.
3. Quem abre o link escreve o nome e clica em **entrar**.
4. Cada um clica em **entrar na partida**.

A partida roda no PC de quem criou a sala, então essa pessoa deve ter a melhor internet do grupo. Se ela sair, a sala fecha. Só ela escolhe o mapa e as regras, e pode trocar tudo no meio pelo botão **mudar modo e mapa**.

Sala **privada** não precisa de conta. Salas **pra amigos** e **públicas** aparecem numa lista pra quem tem conta. A conta pede só nome e senha, e guarda opções, teclas, armas e personagem. Como não há e-mail, **não dá pra recuperar senha esquecida**.

## Modos

| Modo | Como ganha | Morreu? |
|---|---|---|
| mata-mata | o time que matar mais no tempo | renasce em 3 segundos |
| eliminação | o último time de pé | espera e assiste |
| casual | um time planta a **bombona** no curral ou na horta, o outro desarma. Na metade, troca | espera e assiste |
| rouba-bandeira | pegue a bandeira deles e traga até a sua, três vezes | renasce |
| escadinha | cada morte dá a próxima arma. Quem matar com a faca no fim leva | renasce |

Os peixes de tênis não são de time nenhum. Aperte E perto de um pra ele te seguir.

## Rodar no seu PC

Precisa do [Node.js](https://nodejs.org) 22.12 ou mais novo e do Git.

```bash
git clone https://github.com/pxotitas/cs-de-merda67.git shitty-fps
cd shitty-fps
npm install
npm run dev
```

Abra o endereço que aparecer no terminal (normalmente `http://localhost:5173`).

| Comando | O que faz |
|---|---|
| `npm run dev` | Abre o jogo e recarrega sozinho quando o código muda |
| `npm test` | Roda os testes de movimento, tiro, mapa e rede |
| `npm run check` | Tipos, testes e build. Precisa passar antes de todo commit |

## Controles

| Tecla | Ação |
|---|---|
| WASD | Andar |
| Clique | Atirar |
| Botão direito (segurando) | Olhar pela alça da arma, ou golpe forte no corpo a corpo |
| R | Recarregar |
| 1 a 5 | Principal, secundária, corpo a corpo, granada e bugiganga |
| G, F | Granada e bugiganga |
| Q | Arma anterior |
| B | Arsenal |
| Alt | Câmera: primeira, terceira e segunda pessoa |
| E | Plantar, desarmar e chamar peixe |
| Enter ou T | Conversar com todos |
| Y | Conversar só com o time |
| Tab | Placar |
| Espaço ou roda do mouse | Pular |
| C | Agachar |
| Ctrl ou X | Ligar e desligar a corrida (gasta fôlego) |
| Shift | Andar sem fazer barulho |
| Esc | Pausar. De novo, em até 6 segundos, sai da tela cheia |
| F11 | Entrar e sair da tela cheia |
| F3 | Fps, posição, custo do render e ping |

Quase todas dá pra trocar na página **controles**. O desenho da cruz muda na página **mira**, e dá pra passar o código dela pros amigos.

### Celular e tablet

Abra o mesmo link com o aparelho deitado. A esquerda da tela anda (empurre pouco pra não fazer barulho, e além da borda pra correr) e o resto mira. O dedo que atira também mira. Toque na arma, embaixo, pra trocar. Tamanho, lugar dos botões, sensibilidade e ajuda de mira ficam na página **controles**.

No iPhone o Safari não deixa o site abrir em tela cheia: use **Compartilhar > Adicionar à Tela de Início**. Pra criar a sala, prefira um PC, porque a partida roda em quem criou.

- **Tiro:** mirar, parar e agachar fecham a mira. Cabeça vale quatro vezes mais.
- **Peso:** arma pesada deixa lento. Na faca você corre mais, e nas gêmeas mais ainda.
- **Rocket jump:** pule e atire o rojão no chão.
- **Barris:** explodem, puxam os vizinhos e às vezes soltam munição, curativo ou granada.
- **Dá pra quebrar:** caixote, vidro, vaso, cadeira, mesa, banco, boneco de neve, abóbora, presente e privada. Caixote, vaso e presente às vezes escondem coisa. O que segura algo em cima é firme.
- **Treino:** jogando sozinho, há quatro bonecos do outro lado do mapa. Granada e bugiganga acabam como na partida; trocar qualquer arma no arsenal (B) enche o kit de novo.
- **Bhop:** segure W e espaço. Cada pulo emendado sai mais rápido, até 360 de velocidade, e a mira faz a curva. Soltando o W, segurando A ou D e virando a mira pro mesmo lado dá pra passar disso.
- **Corrida:** em janela, prefira o X, porque Ctrl+W fecha a aba do navegador.
- **Surf:** caia na rampa, solte o W e segure A ou D na direção dela.
- **Pulo agachado:** pule e agache no ar pra alcançar caixas mais altas.

Se estiver lento, ponha os gráficos no baixo, escolha uma resolução menor, diminua a distância de visão ou desligue as sombras nas opções. Aperte F3 pra ver o fps.

## Contribuir usando o Claude

O repo já tem o contexto de que o Claude precisa. Ele só tem que conseguir ler e editar os arquivos: abra a pasta do projeto numa sessão de código ou conecte o repositório do GitHub. Você também precisa ser colaborador do repo ou trabalhar num fork.

1. **Escolha uma tarefa** em [docs/TODO.md](docs/TODO.md) e avise o grupo, pra duas pessoas não fazerem a mesma coisa.
2. **Peça uma tarefa por conversa.** Conversa nova pra tarefa nova.
3. **Jogue e teste** antes de aceitar. O Claude roda os testes, mas não sente se o jogo está gostoso.
4. **Abra um pull request** e peça pra alguém olhar.

Um bom primeiro pedido:

> Leia o CLAUDE.md e o docs/TODO.md. Quero fazer a tarefa 5.1. Antes de escrever código, me explica o plano em poucas linhas e pergunta o que estiver em dúvida.

O que ajuda o Claude a acertar:

- **Diga o resultado que você quer ver**, não só o assunto. "Quando eu levar tiro, a borda da tela pisca vermelho por meio segundo" funciona melhor que "melhora o dano".
- **Em bug, conte o que fez, o que aconteceu e o que devia acontecer.** Cole o erro do console (F12) inteiro. Print ajuda.
- **Em mapa, passe a posição do F3.** "Tem um buraco em 12.0 0.0 -3.5" poupa muita volta.
- **Se ele errar, explique o que ficou errado** em vez de só pedir de novo.
- **Pergunte o porquê** quando não entender uma mudança. Não aceite código que ninguém do grupo sabe explicar.

Nunca cole senha, token ou chave na conversa nem no código.

## Publicação na Vercel

Já está configurada. Todo push na `main` atualiza https://shitty-fps.vercel.app sozinho, então rode `npm run check` antes.

O jogo é um site estático (framework Vite, build `npm run build`, saída `dist`) e não precisa de variáveis de ambiente. As contas ficam num projeto Supabase (veja [docs/SEGURANCA.md](docs/SEGURANCA.md)). A única que existe, `VITE_PEER_SERVER`, é opcional e está em [docs/REDE.md](docs/REDE.md).

## Documentação

| Arquivo | Pra quê |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Regras do projeto. O Claude lê primeiro |
| [docs/TODO.md](docs/TODO.md) | O que está pronto e o que falta |
| [docs/CONTEXTO.md](docs/CONTEXTO.md) | Decisões tomadas e os motivos |
| [docs/REDE.md](docs/REDE.md) | Como o multiplayer P2P funciona |
| [docs/MAPA.md](docs/MAPA.md) | Como mexer no mapa, nas peças e nas texturas |
| [docs/SEGURANCA.md](docs/SEGURANCA.md) | Contas, salas e o que protege os dados |
| [docs/DESEMPENHO.md](docs/DESEMPENHO.md) | Como o render é leve e como não estragar isso |
| [docs/CREDITOS.md](docs/CREDITOS.md) | De onde vieram texturas, sons e fontes |

## Licença

Código sob [MIT](LICENSE). As texturas e os sons têm licença própria, listada nos créditos. Os memes dos quadros e do telão não são livres.
