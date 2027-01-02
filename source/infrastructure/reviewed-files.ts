import type { Administrator } from '#source/infrastructure/administrators';
import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { isOwnerProfile } from '#source/infrastructure/access-profile';
import { reachesSuggestion } from '#source/infrastructure/administrators';
import { attachmentIdsOf, sendAttachment } from '#source/infrastructure/attachments';
import { HttpStatus } from '#source/infrastructure/http-status';
import { reachedFinds } from '#source/infrastructure/research';
import { storedSuggestions } from '#source/infrastructure/stored-suggestions';

export async function sendReviewedFile(
  environment: Environment,
  id: string,
  administrator: Administrator,
): Promise<Response> {
  if (!isOwnerProfile(administrator.profile)) {
    const [finds, suggestions] = await Promise.all([
      reachedFinds(environment, administrator),
      storedSuggestions(environment),
    ]);
    const reached = suggestions.flatMap((stored) =>
      reachesSuggestion(administrator, stored) ? [stored.suggestion] : [],
    );
    if (![finds, reached].flat().some((record) => attachmentIdsOf(record).includes(id))) {
      throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.fileNotFound);
    }
  }
  return sendAttachment(environment, id);
}
