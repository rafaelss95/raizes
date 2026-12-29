export class UnreadableFamilyError extends Error {
  constructor() {
    super('The page has no readable family data.');
    this.name = 'UnreadableFamilyError';
  }
}
