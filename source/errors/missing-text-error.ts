export class MissingTextError extends Error {
  constructor(key: string) {
    super(`The page markup asks for ${key}, which has no text.`);
    this.name = 'MissingTextError';
  }
}
