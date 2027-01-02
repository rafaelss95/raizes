export class BusyPageError extends Error {
  constructor(remaining: string, cause: unknown) {
    super(`The page still had ${remaining}.`, { cause });
    this.name = 'BusyPageError';
  }
}
