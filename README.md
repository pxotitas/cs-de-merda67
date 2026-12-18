# cs de merda

Joguinho de tiro 3D que roda no navegador, feito pra jogar com os amigos. Visual de pixel art em formas variadas, sem instalar nada.

![Praça central do mapa vila](docs/vila.jpg)

**Estado atual:** fase 1 pronta. Dá pra andar, pular, agachar e explorar o mapa sozinho. Ainda não tem multiplayer nem tiro. O que falta está em [docs/TODO.md](docs/TODO.md).

## Rodar no seu PC

Precisa do [Node.js](https://nodejs.org) 22.12 ou mais novo e do Git.

```bash
git clone https://github.com/pxotitas/cs-de-merda67.git
cd cs-de-merda67
npm install
npm run dev
```

Abra o endereço que aparecer no terminal (normalmente `http://localhost:5173`).

| Comando | O que faz |
|---|---|
| `npm run dev` | Abre o jogo e recarrega sozinho quando o código muda |
| `npm test` | Roda os testes de movimento e de mapa |
| `npm run check` | Tipos, testes e build. Precisa passar antes de todo commit |

## Controles

| Tecla | Ação |
|---|---|
| WASD | Andar |
| Espaço | Pular |
| C | Agachar |
| Shift | Andar sem fazer barulho |
| Esc | Menu e opções |
| F3 | Fps, posição e custo do render |

Se estiver lento, baixe a resolução ou desligue as sombras no menu.

## Contribuir usando o Claude

O repo já tem o contexto de que o Claude precisa. Ele só tem que conseguir ler e editar os arquivos: abra a pasta do projeto numa sessão de código ou conecte o repositório do GitHub. Você também precisa ser colaborador do repo ou trabalhar num fork.

1. **Escolha uma tarefa** em [docs/TODO.md](docs/TODO.md) e avise o grupo, pra duas pessoas não fazerem a mesma coisa.
2. **Peça uma tarefa por conversa.** Conversa nova pra tarefa nova.
3. **Jogue e teste** antes de aceitar. O Claude roda os testes, mas não sente se o jogo está gostoso.
4. **Abra um pull request** e peça pra alguém olhar.

Um bom primeiro pedido:

> Leia o CLAUDE.md e o docs/TODO.md. Quero fazer a tarefa 2.1. Antes de escrever código, me explica o plano em poucas linhas e pergunta o que estiver em dúvida.

O que ajuda o Claude a acertar:

- **Diga o resultado que você quer ver**, não só o assunto. "Quando eu levar tiro, a borda da tela pisca vermelho por meio segundo" funciona melhor que "melhora o dano".
- **Em bug, conte o que fez, o que aconteceu e o que devia acontecer.** Cole o erro do console (F12) inteiro. Print ajuda.
- **Em mapa, passe a posição do F3.** "Tem um buraco em 12.0 0.0 -3.5" poupa muita volta.
- **Se ele errar, explique o que ficou errado** em vez de só pedir de novo.
- **Pergunte o porquê** quando não entender uma mudança. Não aceite código que ninguém do grupo sabe explicar.

Nunca cole senha, token ou chave na conversa nem no código.

## Publicar na Vercel

O jogo é um site estático, então não precisa de configuração extra.

1. Na Vercel, crie um projeto novo e importe `pxotitas/cs-de-merda67`.
2. Confira se o framework detectado é **Vite** (build `npm run build`, saída `dist`).
3. Publique.

Depois disso, todo push na `main` atualiza o site. Pull requests ganham um link de prévia, bom pra testar com o grupo antes de juntar.

## Documentação

| Arquivo | Pra quê |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Regras do projeto. O Claude lê primeiro |
| [docs/TODO.md](docs/TODO.md) | O que está pronto e o que falta |
| [docs/CONTEXTO.md](docs/CONTEXTO.md) | Decisões tomadas e os motivos |
| [docs/REDE.md](docs/REDE.md) | Como o multiplayer P2P deve funcionar |
| [docs/MAPA.md](docs/MAPA.md) | Como mexer no mapa, nas peças e nas texturas |
| [docs/CREDITOS.md](docs/CREDITOS.md) | De onde vieram texturas, sons e fontes |

## Licença

Código sob [MIT](LICENSE). As texturas e os sons têm licença própria, listada nos créditos.
