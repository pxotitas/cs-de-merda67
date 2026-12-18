/** Sorteia sem repetir. Só volta a repetir quando todos já saíram, e nunca o mesmo duas vezes seguidas. */
export class ShuffleBag<T> {
  private left: T[] = [];
  private last: T | undefined;

  constructor(private readonly items: readonly T[], private readonly random: () => number = Math.random) {}

  restart(): void {
    this.left = [];
  }

  next(): T {
    if (this.left.length === 0) this.left = [...this.items];
    const choices = this.left.length > 1 ? this.left.filter((item) => item !== this.last) : this.left;
    const item = choices[Math.floor(this.random() * choices.length)];
    this.left.splice(this.left.indexOf(item), 1);
    this.last = item;
    return item;
  }
}
