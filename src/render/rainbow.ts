import { Color } from 'three';

/** Segundos em cada cor, já contando a passagem pra seguinte. */
const STAY = 1.25;
const DYES = ['#f2f2ee', '#f08a2a', '#c65bc0', '#5aaedb', '#f2cf30', '#82c926', '#ee93b3', '#5b6166', '#2fa0a5', '#8040b8', '#3c50b5', '#8a5a34', '#5f8427', '#c03a30'].map((hex) => new Color(hex));

/** A cor da lã que não para quieta. Todo mundo vê a mesma, porque sai do relógio. */
export function rainbowAt(seconds: number, into = new Color()): Color {
  const place = Math.max(0, seconds) / STAY;
  const from = Math.floor(place) % DYES.length;
  return into.copy(DYES[from]).lerp(DYES[(from + 1) % DYES.length], place % 1);
}
