import { expect, it } from 'vitest';
import { LOOPED_SOUNDS, SHORT_SOUNDS } from '../src/audio/sounds';
import { TRACKS } from '../src/kart/tracks';
import { MAPS } from '../src/map';

const namesOf = (files: Record<string, unknown>) => Object.keys(files).map((path) => path.split('/').at(-1)!.replace('.mp3', '')).sort();

it('todo mapa e toda pista têm música', () => {
  expect(namesOf(import.meta.glob('../public/music/*.mp3'))).toEqual([...MAPS, ...TRACKS].map(({ id }) => id).sort());
});

it('os sons da lista são os que existem, sem faltar nem sobrar', () => {
  expect(namesOf(import.meta.glob('../public/sounds/*.mp3'))).toEqual([...SHORT_SOUNDS, ...LOOPED_SOUNDS].sort());
});
