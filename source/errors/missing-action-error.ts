export class MissingActionError extends Error {
  constructor(action: string) {
    super(`The page action ${action} is used before it is registered.`);
    this.name = 'MissingActionError';
  }
}
