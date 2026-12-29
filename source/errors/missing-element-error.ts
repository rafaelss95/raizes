export class MissingElementError extends Error {
  constructor(name: string) {
    super(`The page has no element for ${name}.`);
    this.name = 'MissingElementError';
  }
}
