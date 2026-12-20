import { loadText, saveText } from '../browser/storage';
import { ACHIEVEMENTS, COLLECTIONS, COUNTERS, type Achievement, type Collection, type Counter } from './list';

export const PROGRESS_KEY = 'achievements';
const MOST_ITEMS = 120;

export interface Progress {
  counts: Record<Counter, number>;
  seen: Record<Collection, string[]>;
}

const empty = (): Progress => ({
  counts: Object.fromEntries(COUNTERS.map((name) => [name, 0])) as Progress['counts'],
  seen: { guns: [], maps: [] },
});

/** O texto vem do navegador ou da conta, então tudo é conferido. */
export function readProgress(text: string | null): Progress {
  const progress = empty();
  let data: { counts?: Record<string, unknown>; seen?: Record<string, unknown> } | null = null;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    return progress;
  }
  for (const name of COUNTERS) {
    const value = data?.counts?.[name];
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) progress.counts[name] = value;
  }
  for (const name of COLLECTIONS) {
    const list = data?.seen?.[name];
    if (Array.isArray(list)) progress.seen[name] = [...new Set(list.filter((item): item is string => typeof item === 'string' && item.length < 32))].slice(0, MOST_ITEMS);
  }
  return progress;
}

/** Jogou num PC sem conta e entrou nela depois: fica o maior de cada. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const merged = empty();
  for (const name of COUNTERS) merged.counts[name] = Math.max(a.counts[name], b.counts[name]);
  for (const name of COLLECTIONS) merged.seen[name] = [...new Set([...a.seen[name], ...b.seen[name]])];
  return merged;
}

export function amountOf({ counts, seen }: Progress, { of }: Achievement): number {
  return of === 'guns' || of === 'maps' ? seen[of].length : counts[of];
}

export const unlocked = (progress: Progress): string[] => ACHIEVEMENTS.filter((one) => amountOf(progress, one) >= one.goal).map(({ id }) => id);

export const loadProgress = (): Progress => readProgress(loadText(PROGRESS_KEY));
export const saveProgress = ({ counts, seen }: Progress): void => {
  const rounded = Object.fromEntries(Object.entries(counts).map(([name, value]) => [name, Math.round(value)]));
  saveText(PROGRESS_KEY, JSON.stringify({ counts: rounded, seen }));
};
