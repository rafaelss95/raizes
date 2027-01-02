import { explainMissingFile } from '#source/client/app/lazy-parts';
import { shownAddress } from '#source/client/app/page-address';
import { showBookNote } from '#source/client/scenes/book/book-desk';
import { MissingFileError } from '#source/errors/missing-file-error';

export async function explainBookFailure(
  error: unknown,
  { onRetry, text }: BookFailure,
): Promise<void> {
  showBookNote(text, true);
  if (error instanceof MissingFileError) {
    await explainMissingFile({ address: shownAddress, onRetry });
  }
}

type BookFailure = { onRetry: () => void; text: string };
