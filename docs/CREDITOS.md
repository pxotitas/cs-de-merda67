# Créditos

Todo arquivo de terceiros precisa estar listado aqui antes de entrar no repo.

## Texturas (`public/textures`)

| Arquivos | Autor | Licença | Origem |
|---|---|---|---|
| Todas, menos as listadas abaixo | XSSheep (Pixel Perfection), mantido por Athemis e colaboradores | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br) | [PixelPerfectionCE](https://github.com/Athemis/PixelPerfectionCE) |
| `asphalt`, `brick_red`, `coxinha`, `guarana`, `plastic_*`, `snow` | Feitas pra este projeto | MIT | Este projeto |
| `blade`, `gun_dark`, `gun_metal` | Recolorações de concreto do mesmo pacote | CC BY-SA 4.0 | Este projeto |
| `camo` | Feita pra este projeto em cima da trama de lã do mesmo pacote | CC BY-SA 4.0 | Este projeto |

**O que mudamos:** nomes dos arquivos, brilho e saturação de pedras, areia e grama, e a cor de `burlap`, `grass`, `grass_top`, `hay`, `leaves`, `metal`, `skin` e `water`. `roof_tiles` é um desenho nosso sobre `red_terracotta`.

A licença pede que versões modificadas dessas texturas continuem em CC BY-SA 4.0 e citem o autor. O código do jogo segue em MIT.

`public/textures-hd` é a mesma coisa em 64×64, repintada por cima por `scripts/paint_textures.py`. Cada arquivo segue a licença do original.

## Personagens

Nossos: as ovelhas e os bodes ficam em `src/render/sheep.ts` e `flock.ts`, e os peixes de tênis em `fish.ts`. A pelagem é a textura de reboco do mapa, tingida em `fur.ts`.

## Logo (`public/ui/logo.webp` e `public/icons`)

Nossa: é a ovelha roxa do jogo (`src/render/sheep.ts`), fotografada dentro de uma mira.

## Objetos e comida

Carros, comidas, lápides, neve, canhão, móveis e enfeites são de [Kenney](https://kenney.nl), em CC0: Car Kit, Food Kit, Furniture Kit, Graveyard Kit, Holiday Kit, Pirate Kit, Castle Kit, Survival Kit, Watercraft Kit, City Kit Roads. Ficam em `src/pieces/kit.json` e `kitMesh.json`, convertidos por `scripts/build_kit.py` a partir do repositório [shorepine/kenney](https://github.com/shorepine/kenney). O pastel, o foguete e a flecha são nossos.

## Memes (`public/posters`, `public/video`, `public/sky`, `public/ui/ovelha.webp` e `kill_*`)

**Sem licença livre.** São easter eggs enviados pela dona do projeto, pra um jogo sem fins lucrativos entre amigos. Se alguém com direito sobre eles pedir, remova os arquivos.

| Arquivo | O que é |
|---|---|
| `sorriso_ronaldo.jpg` | Foto do meme Sorriso Ronaldo |
| `gato_sol.jpg` | Meme do gato sol, autoria desconhecida |
| `cachorro_maca`, `cachorro_chapeu`, `mercado`, `bandeira_trans`, `corinthians`, `snoopy` (`.jpg`) | Imagens da pasta da dona. Corinthians e Snoopy são marcas dos seus donos |
| `ovelha.jpg`, `ovelha.webp` | Ovelha emo, meme de autoria desconhecida. Só rola pela tela e aparece num quadro |
| `sun.webp`, `moon.webp` | Sol e lua do céu, autoria desconhecida |
| `kill_1` a `kill_9` (`.mp3`) | Sons de sequência de mortes: vine boom, notificações, trecho de Turn Down for What e outros |
| `baldi.mp4` | Montagem com o Baldi, personagem de Baldi's Basics (mystman12) |

## Sons (`public/sounds`)

Os da tabela são de [Kenney](https://kenney.nl), em CC0, convertidos pra MP3. Os outros (tiros, faca, recarga, acertos, impacto, passo e a ira do céu) foram sintetizados pra este projeto, em MIT.

| Arquivos | Origem |
|---|---|
| `death`, `hit`, `jump`, `land`, `steps`, `weapon_change` | [Starter Kit FPS](https://github.com/KenneyNL/Starter-Kit-FPS) |
| `ambience`, `click` | [Starter Kit City Builder](https://github.com/KenneyNL/Starter-Kit-City-Builder) |
| `ui_*` | [Interface Sounds](https://kenney.nl/assets/interface-sounds) |
| `voice_*` | [Voiceover Pack: Fighter](https://kenney.nl/assets/voiceover-pack-fighter) e [Voiceover Pack](https://kenney.nl/assets/voiceover-pack) |
| `eat`, `bow`, `pickup`, `throw` | [RPG Audio](https://kenney.nl/assets/rpg-audio) |
| `explosion`, `rocket` | [Sci-fi Sounds](https://kenney.nl/assets/sci-fi-sounds) |
| `flashbang`, `launcher` | Interface Sounds |
| `round_*`, `match_over` | [Music Jingles](https://kenney.nl/assets/music-jingles) |

Os de quebrar vêm do [Minetest Game](https://github.com/luanti-org/minetest_game), misturados e com o tom mudado:

| Arquivo | Feito com sons do Freesound |
|---|---|
| `break_glass` | [cmusounddesign 71947](https://freesound.org/people/cmusounddesign/sounds/71947/) e [Tomlija 97669](https://freesound.org/people/Tomlija/sounds/97669/), CC BY 3.0 |
| `break_clay` | [lsprice 88808](https://freesound.org/people/lsprice/sounds/88808/) e [Benboncan 71823](https://freesound.org/people/Benboncan/sounds/71823/), CC BY 3.0; [lolamadeus 179341](https://freesound.org/people/lolamadeus/sounds/179341/), CC0 |
| `break_wood` | [HerbertBoland 33206](https://freesound.org/people/HerbertBoland/sounds/33206/), CC BY 3.0; [Sheyvan 476113](https://freesound.org/people/Sheyvan/sounds/476113/), CC0 |
| `break_plastic` | HerbertBoland 33206, CC BY 3.0 |
| `break_snow` | [Ryding 94337](https://freesound.org/people/Ryding/sounds/94337/), CC0 |

Sintetizados pra este projeto: `night` (grilos), `radio` (a batida do boteco da favela), `smoke` e `spring`.

## Fontes

Todas em SIL Open Font License 1.1, pelo pacote do Fontsource:

| Vai junto com o jogo | No lugar de |
|---|---|
| Comic Neue | Comic Sans MS |
| Caesar Dressing | Jokerman |
| Mystery Quest | Curlz MT |
| Emilys Candy | Papyrus |

As da direita são pagas, então não estão no repo. Quem tem elas instaladas no computador vê as originais.
