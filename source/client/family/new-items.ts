export class NewItems {
  #current: ReadonlySet<string> = new Set();
  #shown: ReadonlySet<string> = new Set();

  has(id: string): boolean {
    return this.#shown.has(id);
  }

  keep(ids: ReadonlySet<string>): boolean {
    const hasMore = [...ids].some((id) => !this.#shown.has(id));
    this.#current = ids;
    this.#shown = new Set([[...this.#shown], [...ids]].flat());
    return hasMore;
  }

  refresh(): void {
    this.#shown = this.#current;
  }

  shown(): ReadonlyArray<string> {
    return [...this.#shown];
  }
}

export const newDocuments = new NewItems();
export const newPeople = new NewItems();
