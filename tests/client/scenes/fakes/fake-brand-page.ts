export class FakePage {
  readonly #paths = [{ getAttribute: (): string => 'M0 0L10 0L10 10Z' }];

  querySelectorAll(): ReadonlyArray<PathElement> {
    return this.#paths;
  }
}

type PathElement = { getAttribute: (name: string) => string };
