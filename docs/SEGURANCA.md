# segurança

## o que a gente guarda

nome, senha embaralhada pelo supabase (a gente nunca vê), opções do jogo, amizades, salas abertas, conquistas e, se a pessoa quiser, uma foto de perfil de 128 px. não pedimos e-mail nem nada pessoal.

## contas

| proteção | onde |
|---|---|
| cada pessoa só lê e muda o que é dela (RLS em todas as tabelas) | `supabase/migrations/` |
| só dá pra se cadastrar pela função `signup`, que confere origem, nome, tamanho da senha e limite por IP. o banco só aceita o usuário que ela anunciou no último minuto | `supabase/functions/signup/`, `0003_fix_signup_guard.sql` |
| foto e conquistas: só a própria pessoa muda, e só amigo aceito vê. o banco recusa o que não for imagem embutida e pequena, e o jogo confere de novo antes de mostrar | `0004_showcases.sql`, `src/account/photo.ts` |
| adicionar amigo e pedir bilhete têm limite de tentativas | `limit_rate`, na migração 0001 |
| trocar a senha e apagar a conta pedem a senha atual | `src/account/client.ts` |
| apagar a conta apaga tudo dela | `on delete cascade` |

a chave que aparece em `src/account/client.ts` é a publicável, feita pra ficar no navegador mesmo. quem protege os dados é o RLS. já a chave de serviço (`service_role` ou `sb_secret`) passa por cima dele, então **nunca** vai pro repo nem pro navegador.

## salas

- o código tem 6 caracteres sorteados com `crypto`.
- quem tem conta prova quem é com um bilhete que só vale uma vez e vence rápido. o host nunca recebe a senha nem a sessão de ninguém.
- em sala só pra amigos, o servidor só dá bilhete pra amigo de quem criou.
- os dois lados conferem toda mensagem. tem mais em "cuidados", no `REDE.md`.

## site

o `vercel.json` só deixa rodar script do próprio site e só deixa conectar no supabase e no peerjs. se entrar um serviço novo, coloca ele em `connect-src`, senão o navegador bloqueia.

## o que não dá pra prometer

- p2p mostra o IP de quem tá na sala pros outros. na sala pública a tela avisa.
- o host pode trapacear, porque a partida roda no pc dele.
- senha esquecida não volta, porque não tem e-mail.
- projeto grátis do supabase pausa depois de um tempo sem uso. sala privada continua funcionando, mas conta e lista de salas não. pra voltar é só religar no painel.
