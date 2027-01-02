export class UnreadTextsError extends Error {
  readonly isExplained: boolean;
  override name = 'UnreadTextsError';

  constructor(message: string, isExplained: boolean) {
    super(message);
    this.isExplained = isExplained;
  }
}
