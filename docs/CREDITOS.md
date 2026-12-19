# créditos

todo arquivo que não é nosso tem que estar nessa lista antes de entrar no repo.

## texturas (`public/textures`)

| arquivos | autor | licença | origem |
|---|---|---|---|
| todas, menos as listadas abaixo | XSSheep (Pixel Perfection), mantido por Athemis e colaboradores | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br) | [PixelPerfectionCE](https://github.com/Athemis/PixelPerfectionCE) |
| `asphalt`, `brick_red`, `coxinha`, `guarana`, `plastic_*`, `snow` | feitas pra este projeto | MIT | este projeto |
| `blade`, `gun_dark`, `gun_metal` | recolorações de concreto do mesmo pacote | CC BY-SA 4.0 | este projeto |
| `camo` | feita pra este projeto em cima da trama de lã do mesmo pacote | CC BY-SA 4.0 | este projeto |

**o que mudamos:** nomes dos arquivos, brilho e saturação de pedras, areia e grama, e a cor de `burlap`, `grass`, `grass_top`, `hay`, `leaves`, `metal`, `skin` e `water`. `roof_tiles` é um desenho nosso sobre `red_terracotta`.

a licença pede que versões modificadas dessas texturas continuem em CC BY-SA 4.0 e citem o autor. o código do jogo segue em MIT.

`public/textures-hd` é a mesma coisa em 64×64, repintada por cima por `scripts/paint_textures.py`. cada arquivo segue a licença do original.

## personagens

as texturas `wallpaper`, `carpet`, `ceiling_tile`, `lamp_panel`, `lava` e `checker` são nossas, desenhadas por `scripts/paint_own.py`. os karts, os itens e o zelador também (`kartModel.ts`, `itemModels.ts` e `janitorMesh.ts`), e o motor e o zumbido de lâmpada são feitos na hora pelo navegador.

nossos: as ovelhas e os bodes ficam em `src/render/sheep.ts` e `flock.ts`, e os peixes de tênis em `fish.ts`. a pelagem é a textura de reboco do mapa, tingida em `fur.ts`.

## logo (`public/ui/logo.webp` e `public/icons`)

nossa: é a ovelha roxa do jogo (`src/render/sheep.ts`), fotografada dentro de uma mira.

## objetos e comida

carros, comidas, lápides, neve, canhão, móveis e enfeites são de [Kenney](https://kenney.nl), em CC0: Car Kit, Food Kit, Furniture Kit, Graveyard Kit, Holiday Kit, Pirate Kit, Castle Kit, Survival Kit, Watercraft Kit, City Kit Roads. ficam em `src/pieces/kit.json` e `kitMesh.json`, convertidos por `scripts/build_kit.py` a partir do repositório [shorepine/kenney](https://github.com/shorepine/kenney). o pastel, o foguete e a flecha são nossos.

## memes (`public/posters`, `public/video`, `public/sky`, `public/ui/ovelha.webp` e `kill_*`)

**sem licença livre.** são easter eggs que a dona do projeto mandou, pra um jogo entre amigos e sem fins lucrativos. se alguém com direito sobre eles pedir, tira os arquivos.

| arquivo | o que é |
|---|---|
| `sorriso_ronaldo.jpg` | foto do meme sorriso ronaldo |
| `gato_sol.jpg` | meme do gato sol, autoria desconhecida |
| `cachorro_maca`, `cachorro_chapeu`, `mercado`, `bandeira_trans`, `corinthians`, `snoopy` (`.jpg`) | imagens da pasta da dona. Corinthians e Snoopy são marcas dos seus donos |
| `ovelha.jpg`, `ovelha.webp` | ovelha emo, meme de autoria desconhecida. só rola pela tela e aparece num quadro |
| `sun.webp`, `moon.webp` | sol e lua do céu, autoria desconhecida |
| `kill_1` a `kill_9` (`.mp3`) | sons de sequência de mortes: vine boom, notificações, trecho de Turn Down for What e outros |
| `baldi.mp4` | montagem com o Baldi, personagem de Baldi's Basics (mystman12) |

## sons (`public/sounds`)

os da tabela são de [Kenney](https://kenney.nl), em CC0, convertidos pra MP3. os outros (tiros, faca, recarga, acertos, impacto, passo e a ira do céu) foram sintetizados pra este projeto, em MIT.

| arquivos | origem |
|---|---|
| `death`, `hit`, `jump`, `land`, `steps`, `weapon_change` | [Starter Kit FPS](https://github.com/KenneyNL/Starter-Kit-FPS) |
| `ambience`, `click` | [Starter Kit City Builder](https://github.com/KenneyNL/Starter-Kit-City-Builder) |
| `ui_*` | [Interface Sounds](https://kenney.nl/assets/interface-sounds) |
| `voice_*` | [Voiceover Pack: Fighter](https://kenney.nl/assets/voiceover-pack-fighter) e [Voiceover Pack](https://kenney.nl/assets/voiceover-pack) |
| `eat`, `bow`, `pickup`, `throw` | [RPG Audio](https://kenney.nl/assets/rpg-audio) |
| `explosion`, `rocket` | [Sci-fi Sounds](https://kenney.nl/assets/sci-fi-sounds) |
| `flashbang`, `launcher` | Interface Sounds |
| `round_*`, `match_over` | [Music Jingles](https://kenney.nl/assets/music-jingles) |

os de quebrar vêm do [Minetest Game](https://github.com/luanti-org/minetest_game), misturados e com o tom mudado:

| arquivo | feito com sons do Freesound |
|---|---|
| `break_glass` | [cmusounddesign 71947](https://freesound.org/people/cmusounddesign/sounds/71947/) e [Tomlija 97669](https://freesound.org/people/Tomlija/sounds/97669/), CC BY 3.0 |
| `break_clay` | [lsprice 88808](https://freesound.org/people/lsprice/sounds/88808/) e [Benboncan 71823](https://freesound.org/people/Benboncan/sounds/71823/), CC BY 3.0; [lolamadeus 179341](https://freesound.org/people/lolamadeus/sounds/179341/), CC0 |
| `break_wood` | [HerbertBoland 33206](https://freesound.org/people/HerbertBoland/sounds/33206/), CC BY 3.0; [Sheyvan 476113](https://freesound.org/people/Sheyvan/sounds/476113/), CC0 |
| `break_plastic` | HerbertBoland 33206, CC BY 3.0 |
| `break_snow` | [Ryding 94337](https://freesound.org/people/Ryding/sounds/94337/), CC0 |

sintetizados pra este projeto: `night` (grilos), `radio` (a batida do boteco da favela), `smoke` e `spring`.

## fontes

todas em SIL Open Font License 1.1, pelo pacote do Fontsource:

| vai junto com o jogo | no lugar de |
|---|---|
| Comic Neue | Comic Sans MS |
| Caesar Dressing | Jokerman |
| Mystery Quest | Curlz MT |
| Emilys Candy | Papyrus |

as da direita são pagas, então não estão no repo. quem tem elas instaladas no computador vê as originais.
