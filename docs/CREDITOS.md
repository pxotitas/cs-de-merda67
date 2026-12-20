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

as texturas `wallpaper`, `carpet`, `ceiling_tile`, `lamp_panel`, `lava`, `checker`, `hieroglyphs`, `gold` e `nemes` são nossas, desenhadas por `scripts/paint_own.py`. os karts e os itens também (`kartModel.ts` e `itemModels.ts`), e o zumbido de lâmpada é feito na hora pelo navegador.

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
| `cachorro_maca`, `cachorro_chapeu`, `loopcinema`, `bandeira_trans`, `corinthians`, `snoopy` (`.jpg`) | imagens da pasta da dona. Corinthians e Snoopy são marcas dos seus donos |
| `dariacore`, `salsicha_capa`, `jolyne` (`.jpg`) | imagens da pasta da dona, autoria desconhecida. `jolyne` é um desenho no traço de JoJo's Bizarre Adventure (Hirohiko Araki) |
| `gato_olhudo`, `cachorro_dino`, `boa_noite` (`.jpg`) | memes da pasta da dona, autoria desconhecida. são os que passeiam em gm_construção |
| `ovelha.jpg`, `ovelha.webp` | ovelha emo, meme de autoria desconhecida. só rola pela tela e aparece num quadro |
| `sun.webp`, `moon.webp` | sol e lua do céu, autoria desconhecida |
| `kill_1` a `kill_9` (`.mp3`) | sons de sequência de mortes: vine boom, notificações, trecho de Turn Down for What e outros |
| `baldi.mp4` | montagem com o Baldi, personagem de Baldi's Basics (mystman12) |

## sons (`public/sounds`)

tudo em CC0, cortado, misturado e igualado de volume por `scripts/build_sounds.py`, que diz de qual arquivo saiu cada um.

| arquivos | origem |
|---|---|
| tiros, recarga, clique seco e troca de arma | [Free Firearm Sound Library](https://github.com/buddingmonkey/FreeFirearmsSFXLibrary), gravações de armas de verdade por Ben Jaszczak. o corpo grave dos tiros é sintetizado |
| explosão, rojão, lançador, choque e pegar arma | Warfork |
| acertos, passos em cada piso, quedas, lataria, muro e caixa de item | [Impact Sounds](https://kenney.nl/assets/impact-sounds), do Kenney |
| vinhetas de round e partida | [Music Jingles](https://kenney.nl/assets/music-jingles), do Kenney |
| roupa, página virando e interruptor | RPG Audio e UI Audio, do Kenney |
| quebrar, sino, gongo, mola, trovão, mordida, rugido e grito | pacotes CC0 do [rubberduck](https://opengameart.org/users/rubberduck), no OpenGameArt |
| apito de êmbolo e golpe no ar | pacotes "Slide Whistle" e "Organic Wooshes", da coleção lavender.pet |
| `horn`, `drain`, `warp`, `fizz` e `saw` | nossos, feitos por conta em `scripts/build_sounds.py` |
| `kart_go` | [Retro Arcade Sounds Pack](http://www.themotionmonkey.co.uk/free-resources/retro-arcade-sounds/), de The Motion Monkey |
| `motor_car`, `motor_kart`, `skid` e a batida do `kart_spin` | [Starter Kit Racing](https://github.com/KenneyNL/Starter-Kit-Racing), do Kenney. a derrapagem é do Landeplage |
| `nextbot` | um pedaço de Goofy_theme, de G_P, acelerado e estourado |
| `ambience` | [Starter Kit City Builder](https://github.com/KenneyNL/Starter-Kit-City-Builder), do Kenney |

os pacotes foram baixados da coleção [free-sfx-library](https://github.com/Robj1925/free-sfx-library), que guarda a licença de cada um. apitos, bipes e avisos (`kart_beep`, `kart_lap`, `bomb_beep`, `ui_ask` e parecidos) e o `night` (grilos) foram sintetizados pra este projeto, em MIT.

## músicas (`public/music`)

uma por mapa, com o nome do mapa. quase todas em CC0, do [OpenGameArt](https://opengameart.org), pegas do espelho [zuujis-cc0](https://github.com/zuujis-cc0) e preparadas por `scripts/build_music.py`.

| mapa | música | autor |
|---|---|---|
| `backrooms` | [PS2 horror / mystery ambient theme](https://opengameart.org/content/ps2-horror-mystery-ambient-theme) | Tarush Singhal |
| `biblioteca` | [Relaxing Lo-Fi Songs (Low Under the Stars)](https://opengameart.org/content/relaxing-lo-fi-songs) | pickentcode |
| `castelo` | [Castle Stage](https://opengameart.org/content/castle-stage) | MintoDog |
| `cemiterio` | [Haunted Track](https://opengameart.org/content/haunted-track) | Gena Sealov |
| `cidade` | [Cool City](https://opengameart.org/content/cool-city) | MintoDog |
| `construcao` | [Project Marion 03 (Empty Fields)](https://opengameart.org/content/project-marion-03) | Centurion_of_war |
| `deserto` | [Osiris Tomb](https://opengameart.org/content/osiris-tomb) | Bobjt |
| `egito` | [Osiris Tomb](https://opengameart.org/content/osiris-tomb), a versão rápida. provisória, até o leopoldo terminar a dele | Bobjt |
| `estadio` | [Fast Cheerful punk rock lo-fi](https://opengameart.org/content/fast-cheerful-punk-rock-lo-fi) | annandistance |
| `labirinto` | [The Arplands](https://opengameart.org/content/the-arplands) | LordZintick |
| `navio` | [Ghost Beach Spicy](https://opengameart.org/content/ghost-beach-spicy) | Pro Sensory |
| `neve` | [Snow Theme](https://opengameart.org/content/snow-theme) | CleytonKauffman |
| `pista` | [Virtual Rush](https://opengameart.org/content/virtual-rush) | vitalezzz |
| `praia` | [Beach Stage](https://opengameart.org/content/beach-stage) | MintoDog |
| `rampas` | [Trance Adventure](https://opengameart.org/content/trance-adventure) | MintoDog |
| `telhados` | [Urban Theme](https://opengameart.org/content/urban-theme) | MintoDog |
| `torres` | [160BPM Electronic Loop](https://opengameart.org/content/160bpm-electronic-loop) | RUOK |
| `vila` | [Banjo_something](https://opengameart.org/content/banjosomething) | G_P |
| `kart-churrasqueira` | [A Flawless Getaway](https://opengameart.org/content/a-flawless-getaway) | vitalezzz |
| `kart-corredor` | [Hallway](https://opengameart.org/content/hallway) | thenewkgb |
| `kart-cova-rasa` | [Spooky loop](https://opengameart.org/content/spooky-loop-bomba32-wipicks-vs-stumpystrust) | glitchart, wipicks e StumpyStrust |
| `kart-curral` | [Goofy_theme](https://opengameart.org/content/goofytheme) | G_P |
| `kart-fosso` | [Bravery Run](https://opengameart.org/content/bravery-run) | MintoDog |
| `kart-geada` | [Snow Stage](https://opengameart.org/content/snow-stage) | MintoDog |
| `kart-laje-do-ceu` | [As Fast as you Can (Drums and Bass)](https://opengameart.org/content/as-fast-as-you-can-drums-and-bass) | Centurion_of_war |
| `kart-orla` | [Beach Sports Theme](https://opengameart.org/content/beach-sports-theme-loop) | Trex0n |
| `kart-quarteirao` | [Urban Battle](https://opengameart.org/content/urban-battle) | MintoDog |

os funks da `favela` e do `kart-morro` foram compostos pra este projeto, em MIT, dentro do mesmo script. a conga é da [VCSL](https://github.com/sgossner/VCSL), em CC0.

## fontes

todas em SIL Open Font License 1.1, pelo pacote do Fontsource:

| vai junto com o jogo | no lugar de |
|---|---|
| Comic Neue | Comic Sans MS |
| Caesar Dressing | Jokerman |
| Mystery Quest | Curlz MT |
| Emilys Candy | Papyrus |

as da direita são pagas, então não estão no repo. quem tem elas instaladas no computador vê as originais.

`vizinhanca` é um arranjo nosso, em MIT, do tema das seis variações opus 76 de Beethoven (1809), o mesmo da Marcha Turca. as notas vieram da partitura do [Mutopia Project](https://github.com/MutopiaProject/MutopiaProject), digitada por Stelios Samelis e em domínio público.
