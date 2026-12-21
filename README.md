<img src="public/ui/logo.webp" width="160" alt="logo: ovelha roxa low poly de lenço vermelho, dentro de uma mira amarela" />

# G.O.A.T

joguinho de tiro 3d que roda no navegador, feito pra jogar com os amigos. tem cara de pixel art, mas não é só cubo, e não precisa instalar nada.

![tiroteio no mapa favela](public/maps/capa.jpg)

| | |
|---|---|
| ![tiroteio na neve](public/maps/neve.webp) | ![tiroteio no estádio](public/maps/estadio.webp) |
| ![tiroteio na cidade](public/maps/cidade.webp) | ![tiroteio nas torres](public/maps/torres.webp) |

pra jogar: https://goat-fps.vercel.app

por enquanto dá pra jogar em times, com até 10 pessoas, em 20 mapas e 5 modos, e mais 10 pistas no modo kart. rounds, tempo e troca de mapa são com quem cria a sala. cada um leva cinco coisas: arma principal, secundária, corpo a corpo, granada e uma bugiganga. o que ainda falta tá em [docs/TODO.md](docs/TODO.md).

## jogar com os amigos

1. alguém escreve o nome, clica em **criar partida** e escolhe modo, mapa, rounds e quem pode entrar.
2. clica em **copiar convite** e manda o link no grupo.
3. quem abrir o link escreve o nome e clica em **entrar**.
4. aí cada um clica em **entrar na partida**.

a partida roda no pc de quem criou a sala, então deixa isso com quem tem a melhor internet. se essa pessoa sair, a sala fecha. só ela mexe no mapa e nas regras, e dá pra trocar no meio do jogo em **mudar modo e mapa**.

sala privada não precisa de conta. as salas pra amigos e as públicas aparecem numa lista pra quem tem uma. a conta é só nome e senha, e guarda suas opções, teclas, armas e personagem. como a gente não pede e-mail, **senha esquecida não volta**.

## modos

| modo | como ganha | morreu? |
|---|---|---|
| mata-mata | o time que matar mais no tempo | volta em 3 segundos |
| eliminação | o último time de pé | espera e assiste |
| casual | um time planta a **bombona** e o outro desarma. tem dinheiro, loja e troca de lado na metade | espera e assiste |
| rouba-bandeira | pega a bandeira deles e traz até a sua, três vezes | volta |
| escadinha | cada morte dá a próxima arma. quem matar com a faca no fim leva | volta |

os peixes de tênis não são de time nenhum. aperta E perto de um que ele te segue.

## rodar no seu pc

precisa de [node.js](https://nodejs.org) 22.12 ou mais novo, e git.

```bash
git clone https://github.com/pxotitas/goat.git
cd goat
npm install
npm run dev
```

abre o endereço que aparecer no terminal, normalmente `http://localhost:5173`.

| comando | o que faz |
|---|---|
| `npm run dev` | abre o jogo e recarrega sozinho quando o código muda |
| `npm test` | roda os testes de movimento, tiro, mapa e rede |
| `npm run check` | tipos, testes e build. tem que passar antes de todo commit |

## controles

| tecla | o que faz |
|---|---|
| WASD | andar |
| clique | atirar |
| botão direito (segurando) | olhar pela alça da arma, ou golpe forte no corpo a corpo |
| R | recarregar |
| 1 a 5 | principal, secundária, corpo a corpo, granada e bugiganga |
| G, F | granada e bugiganga |
| Q | arma anterior |
| B | arsenal |
| alt | câmera: primeira, terceira e segunda pessoa |
| E | plantar, desarmar e chamar peixe |
| enter ou T | falar com todo mundo |
| Y | falar só com o time |
| tab | placar |
| espaço ou roda do mouse | pular |
| C | agachar |
| ctrl ou X | ligar e desligar a corrida (gasta fôlego) |
| shift | andar sem fazer barulho |
| esc | pausar. de novo, em até 6 segundos, sai da tela cheia |
| F11 | entrar e sair da tela cheia |
| F3 | fps, posição, custo do render e ping |

quase todas dá pra trocar na página **controles**. o desenho da cruz muda na página **mira**, e dá pra passar o código dela pros amigos.

### celular e tablet

abre o mesmo link com o aparelho deitado. a esquerda da tela anda (empurra pouco pra não fazer barulho, passa da borda pra correr) e o resto mira. o dedo que atira também mira. pra trocar de arma, toca nela, lá embaixo. ajuste a sensibilidade geral da mira em **opções**; o ajuste extra do toque, tamanho e lugar dos botões e ajuda de mira ficam em **controles**.

no iphone o safari não deixa site abrir em tela cheia, então usa **compartilhar > adicionar à tela de início**. e se der, cria a sala por um pc, porque a partida roda em quem criou.

### umas dicas

- mirar, parar e agachar fecham a mira. tiro na cabeça vale quatro vezes mais.
- arma pesada te deixa lento. com a faca você corre mais, e com as gêmeas mais ainda.
- rocket jump: pula e atira o rojão no chão.
- barril explode, puxa os vizinhos e às vezes solta munição, curativo ou granada.
- dá pra quebrar caixote, vidro, vaso, cadeira, mesa, banco, boneco de neve, abóbora, presente e privada. caixote, vaso e presente às vezes escondem coisa. o que tá segurando algo em cima não quebra.
- jogando sozinho você enfrenta quatro bots. a dificuldade muda nas opções, e no "parados" eles viram boneco de treino. granada e bugiganga acabam igual na partida, mas trocar qualquer arma no arsenal (B) enche o kit de novo.
- bhop: segura W e espaço. cada pulo emendado sai mais rápido, até 360 de velocidade, e a mira faz a curva. dá pra passar disso soltando o W, segurando A ou D e virando a mira pro mesmo lado.
- pra correr em janela usa o X, porque ctrl+W fecha a aba.
- surf: cai na rampa, solta o W e segura A ou D na direção dela.
- pulo agachado: pula e agacha no ar pra alcançar caixa mais alta.

se tiver lento, bota o gráfico no baixo, diminui a resolução ou a distância de visão, ou desliga as sombras. o F3 mostra o fps.

## contribuir usando ia

o repo já tem o contexto que as ias precisam, elas só têm que conseguir ler e editar os arquivos. abre a pasta numa sessão de código ou conecta o repositório do github. você também precisa ser colaborador do repo ou trabalhar num fork.

1. escolhe uma tarefa em [docs/TODO.md](docs/TODO.md) e avisa o grupo, pra não ter duas pessoas fazendo a mesma coisa.
2. pede uma tarefa por conversa. tarefa nova, conversa nova.
3. joga e testa antes de aceitar. a ia roda os testes, mas não sabe se o jogo tá gostoso.
4. abre um pull request e pede pra alguém olhar.

um bom primeiro pedido:

> lê o CLAUDE.md e o docs/TODO.md. quero fazer a tarefa 5.1. antes de escrever código, me explica o plano em poucas linhas e pergunta o que estiver em dúvida.

o que ajuda ela a acertar:

- fala o resultado que você quer ver. "quando eu levar tiro, a borda da tela pisca vermelho por meio segundo" funciona bem melhor que "melhora o dano".
- se for bug, conta o que você fez, o que aconteceu e o que devia acontecer. cola o erro do console (F12) inteiro, e print ajuda.
- se for mapa, passa a posição do F3. "tem um buraco em 12.0 0.0 -3.5" economiza muita volta.
- se ela errar, explica o que ficou errado. só pedir de novo não adianta muito.
- não entendeu uma mudança? pergunta. não aceita código que ninguém do grupo sabe explicar.

**nunca cola senha, token ou chave na conversa nem no código.**

## publicação na vercel

já tá configurada. todo push na `main` atualiza https://goat-fps.vercel.app sozinho, então roda o `npm run check` antes.

o jogo é um site estático (framework vite, build `npm run build`, saída `dist`) e funciona sem variável de ambiente. só existe uma, a `VITE_PEER_SERVER`, que é opcional e tá explicada em [docs/REDE.md](docs/REDE.md). as contas ficam num projeto supabase, veja [docs/SEGURANCA.md](docs/SEGURANCA.md).

## documentação

| arquivo | o que tem |
|---|---|
| [CLAUDE.md](CLAUDE.md) | regras do projeto, é o que o claude lê primeiro |
| [docs/TODO.md](docs/TODO.md) | o que tá pronto e o que falta |
| [docs/CONTEXTO.md](docs/CONTEXTO.md) | o que a gente decidiu e por quê |
| [docs/REDE.md](docs/REDE.md) | como funciona o multiplayer p2p |
| [docs/MAPA.md](docs/MAPA.md) | como mexer em mapa, peça e textura |
| [docs/SEGURANCA.md](docs/SEGURANCA.md) | contas, salas e o que protege os dados |
| [docs/BOTS.md](docs/BOTS.md) | como os bots pensam e onde mexer na dificuldade |
| [docs/KART.md](docs/KART.md) | como funciona a direção, e como criar pista e item |
| [docs/DESEMPENHO.md](docs/DESEMPENHO.md) | como o render ficou leve e como não estragar isso |
| [docs/CREDITOS.md](docs/CREDITOS.md) | de onde vieram texturas, sons e fontes |

## licença

o código é [MIT](LICENSE). texturas e sons têm licença própria, tá tudo nos créditos. os memes dos quadros e do telão não são livres.
