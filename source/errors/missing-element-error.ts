export class MissingElementError extends Error {
  constructor(id: string) {
    super(`The page has no element for ${id}.`);
    this.name = 'MissingElementError';
  }
}
