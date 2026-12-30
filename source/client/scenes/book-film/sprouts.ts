export class Sprouts<T extends SproutTime> {
  readonly #grow: (item: T) => void;
  readonly #seconds: number;
  readonly #waiting: T[];
  #young: ReadonlyArray<YoungSprout<T>> = [];

  constructor(items: ReadonlyArray<T>, seconds: number, grow: (item: T) => void) {
    this.#grow = grow;
    this.#seconds = seconds;
    this.#waiting = items.toSorted((one, other) => one.from - other.from);
  }

  get young(): ReadonlyArray<YoungSprout<T>> {
    return this.#young;
  }

  advance(growth: number, elapsed: number): void {
    const step = elapsed / this.#seconds;
    const ready = this.#waiting.filter(({ from }) => from <= growth);
    this.#waiting.splice(0, ready.length);
    const older = [this.#young, ready.map((item) => ({ age: 0, item }))]
      .flat()
      .map(({ age, item }) => ({ age: age + step, item }));
    this.#young = older.filter(({ age }) => age < 1);
    for (const { item } of older.filter(({ age }) => age >= 1)) {
      this.#grow(item);
    }
  }
}

export type SproutTime = { from: number };

export type YoungSprout<T> = { age: number; item: T };
