import { Store } from '#source/client/app/store';

export class NewItems {
  readonly changes = new Store(0);
  #current: ReadonlySet<string> = new Set();
  #shown: ReadonlySet<string> = new Set();

  has(id: string): boolean {
    return this.#shown.has(id);
  }

  keep(ids: ReadonlySet<string>): boolean {
    const hasMore = [...ids].some((id) => !this.#shown.has(id));
    this.#current = ids;
    this.#shown = new Set([[...this.#shown], [...ids]].flat());
    this.#tell();
    return hasMore;
  }

  refresh(): void {
    this.#shown = this.#current;
    this.#tell();
  }

  shown(): ReadonlyArray<string> {
    return [...this.#shown];
  }

  #tell(): void {
    this.changes.change(this.changes.current() + 1);
  }
}

export const newDocuments = new NewItems();
export const newPeople = new NewItems();
