export function find<T extends Element>(selector: string): T {
  return document.querySelector<T>(selector)!;
}
