# Segurança

## O que guardamos

Nome, senha embaralhada pelo Supabase (a gente nunca vê), opções do jogo, amizades e salas abertas. Não pedimos e-mail nem nada pessoal.

## Contas

| Proteção | Onde |
|---|---|
| Cada pessoa só lê e muda o que é dela (RLS em todas as tabelas) | `supabase/migrations/` |
| Cadastro só pela função `signup`, que confere origem, nome, tamanho da senha e limite por IP. O banco só aceita o usuário que ela anunciou no último minuto | `supabase/functions/signup/`, `0003_fix_signup_guard.sql` |
| Adicionar amigo e pedir bilhete têm limite de tentativas | `limit_rate`, na migração 0001 |
| Trocar a senha e apagar a conta pedem a senha atual | `src/account/client.ts` |
| Apagar a conta apaga tudo dela | `on delete cascade` |

A chave em `src/account/client.ts` é a **publicável**, feita pra ficar no navegador. O que protege os dados é o RLS. A chave de serviço (`service_role` ou `sb_secret`) passa por cima dele e **nunca** vai pro repo nem pro navegador.

## Salas

- O código tem 6 caracteres sorteados com `crypto`.
- Quem tem conta prova quem é com um bilhete de uso único, que vence rápido. O host nunca recebe a senha nem a sessão de ninguém.
- Numa sala só pra amigos, o servidor só dá bilhete pra amigo de quem criou.
- Os dois lados conferem toda mensagem. Veja "Cuidados" em `REDE.md`.

## Site

`vercel.json` manda uma política que só deixa rodar script do próprio site e só deixa conectar no Supabase e no PeerJS. Serviço novo precisa entrar em `connect-src`, senão o navegador bloqueia.

## O que não dá pra prometer

- **P2P mostra o IP** de quem está na sala pros outros. A tela avisa na sala pública.
- **O host pode trapacear**, porque a partida roda no PC dele.
- **Senha esquecida não volta**, porque não há e-mail.
- Projeto grátis do Supabase pausa depois de um tempo sem uso. Jogar em sala privada continua funcionando; conta e lista de salas, não. Pra voltar, é só religar no painel.
