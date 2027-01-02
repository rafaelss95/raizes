export class PageArrivals {
  #moving = new Set<string>();
  #onRest: (() => void) | null = null;

  arrived(name: string): void {
    this.#moving.delete(name);
    if (this.#moving.size === 0) {
      const onRest = this.#onRest;
      this.#onRest = null;
      onRest?.();
    }
  }

  isMoving(name: string): boolean {
    return this.#moving.has(name);
  }

  start(names: Iterable<string>, onRest: (() => void) | null = null): void {
    this.#onRest = onRest;
    this.#moving = new Set(names);
  }
}
