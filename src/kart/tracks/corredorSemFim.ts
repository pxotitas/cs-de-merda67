import { circuit } from '../circuit';

export const corredorSemFim = circuit({
  id: 'kart-corredor',
  name: 'corredor sem fim',
  about: 'você bateu no muro errado e veio parar aqui. o zumbido é normal.',
  track: {
    points: [[0, 54], [-46, 54], [-66, 38], [-64, 8], [-44, -10], [-40, -34], [-34, -58], [-8, -66], [16, -40], [48, -54], [70, -32], [54, -2], [26, 6], [32, 34], [24, 52]],
    width: 11,
    shoulder: 1.2,
    walled: true,
    pads: [[0.3, 0], [0.68, 0]],
  },
  look: { road: 'carpet', shoulder: 'carpet', curbs: ['plaster', 'ceiling_tile'], wall: 'wallpaper', wallHeight: 4.6, skirt: 'wallpaper', ceiling: 'ceiling_tile' },
  ground: 'carpet',
  air: { horizon: '#a08f58', zenith: '#a08f58', sun: '#fff0b0', sunPower: 0.5, ambient: '#fff6d2', bounce: '#efe0aa', fog: [16, 85], boost: 1.2 },
  boxes: [0.13, 0.4, 0.58, 0.86],
  indoor: true,
  scatter: [],
});
