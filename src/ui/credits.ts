import { find } from './dom';

interface Credit {
  what: string;
  who: string;
  license: string;
  url: string;
}

/** Tudo que veio de fora. A lista completa, com o que mudamos, está em docs/CREDITOS.md. */
/** Quem faz o jogo. */
const CREW = [
  ['pxotitas', 'dona, ideia e direção'],
  ['reeck', 'da casa'],
  ['nafamato', 'da casa'],
  ['ale', 'da casa'],
] as const;

const CREDITS: readonly { title: string; items: readonly Credit[] }[] = [
  {
    title: 'arte',
    items: [
      { what: 'texturas (Pixel Perfection), com ajustes de cor', who: 'XSSheep, Athemis e colaboradores', license: 'CC BY-SA 4.0', url: 'https://github.com/Athemis/PixelPerfectionCE' },
    ],
  },
  {
    title: 'som',
    items: [
      { what: 'carros, comidas, móveis e enfeites (Car, Food, Furniture, Graveyard, Holiday, Pirate, Castle, Survival, Watercraft e City Kit)', who: 'Kenney', license: 'CC0', url: 'https://kenney.nl/assets/category:3D' },
      { what: 'tiros, recarga e cliques de arma (Free Firearm Sound Library)', who: 'Ben Jaszczak', license: 'CC0', url: 'https://github.com/buddingmonkey/FreeFirearmsSFXLibrary' },
      { what: 'batidas, passos, menu e vinhetas (Impact, Interface, UI, RPG Audio e Music Jingles)', who: 'Kenney', license: 'CC0', url: 'https://kenney.nl/assets/category:Audio' },
      { what: 'motores, pneu cantando e som ambiente (Starter Kits)', who: 'Kenney e Landeplage', license: 'CC0', url: 'https://github.com/KenneyNL/Starter-Kit-Racing' },
      { what: 'quebrar, sino, gongo, mola, trovão e gritos', who: 'rubberduck', license: 'CC0', url: 'https://opengameart.org/users/rubberduck' },
      { what: 'explosão, rojão e choque', who: 'equipe do Warfork', license: 'CC0', url: 'https://warfork.com' },
      { what: 'apitos, golpes no ar e outros efeitos, reunidos na free-sfx-library', who: 'lavender.pet, The Motion Monkey e vários autores', license: 'CC0', url: 'https://github.com/Robj1925/free-sfx-library' },
      { what: 'músicas dos mapas', who: 'MintoDog, vitalezzz, G_P, Pro Sensory, Tarush Singhal, pickentcode, Gena Sealov, Bobjt, annandistance, LordZintick, CleytonKauffman, RUOK, thenewkgb, glitchart, wipicks, StumpyStrust, Centurion_of_war e Trex0n', license: 'CC0', url: 'https://opengameart.org' },
    ],
  },
  {
    title: 'letras',
    items: [
      { what: 'Comic Neue', who: 'Craig Rozynski e Hrant Papazian', license: 'OFL 1.1', url: 'https://fonts.google.com/specimen/Comic+Neue' },
      { what: 'Caesar Dressing', who: 'Open Window', license: 'OFL 1.1', url: 'https://fonts.google.com/specimen/Caesar+Dressing' },
      { what: 'Mystery Quest', who: 'Sideshow', license: 'OFL 1.1', url: 'https://fonts.google.com/specimen/Mystery+Quest' },
      { what: 'Emilys Candy', who: 'Neapolitan', license: 'OFL 1.1', url: 'https://fonts.google.com/specimen/Emilys+Candy' },
    ],
  },
  {
    title: 'código',
    items: [
      { what: 'Three.js', who: 'mrdoob e colaboradores', license: 'MIT', url: 'https://threejs.org' },
      { what: 'navcat, que acha o caminho dos bots', who: 'Isaac Mason e colaboradores', license: 'MIT', url: 'https://github.com/isaac-mason/navcat' },
      { what: 'PeerJS', who: 'Michelle Bu, Eric Zhang e colaboradores', license: 'MIT', url: 'https://peerjs.com' },
      { what: 'Supabase, que guarda as contas', who: 'Supabase', license: 'MIT', url: 'https://supabase.com' },
      { what: 'Vite e Vitest', who: 'equipe do Vite', license: 'MIT', url: 'https://vite.dev' },
      { what: 'TypeScript', who: 'Microsoft', license: 'Apache 2.0', url: 'https://www.typescriptlang.org' },
      { what: 'Fontsource', who: 'Fontsource', license: 'MIT', url: 'https://fontsource.org' },
    ],
  },
  {
    title: 'inspiração',
    items: [
      { what: 'Aviãozinho do Tráfico 3: as letras, as cores e o espírito', who: 'Joeveno', license: 'homenagem, sem arquivos dele', url: 'https://store.steampowered.com/app/3191050' },
    ],
  },
];

export function fillCredits(): void {
  find('#crew').replaceChildren(
    ...CREW.map(([name, role]) => {
      const person = document.createElement('li');
      person.append(Object.assign(document.createElement('strong'), { textContent: name }), role);
      return person;
    }),
  );
  find('#credit-list').replaceChildren(
    ...CREDITS.map(({ title, items }) => {
      const group = document.createElement('section');
      const list = document.createElement('ul');
      for (const { what, who, license, url } of items) {
        const item = document.createElement('li');
        const link = Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noreferrer', textContent: what });
        item.append(link, Object.assign(document.createElement('span'), { textContent: `${who}. ${license}` }));
        list.append(item);
      }
      group.append(Object.assign(document.createElement('h3'), { textContent: title }), list);
      return group;
    }),
  );
}
