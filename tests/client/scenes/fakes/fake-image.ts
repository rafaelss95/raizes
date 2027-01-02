import { MissingElementError } from '#source/errors/missing-element-error';

export class FakeImage {
  naturalWidth = 2000;
  src = '';

  async decode(): Promise<void> {
    await Promise.resolve();
    if (this.src.startsWith('broken')) {
      throw new MissingElementError(this.src);
    }
  }
}
