import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { changeDocumentLevel } from '#source/infrastructure/documents';
import { HttpStatus } from '#source/infrastructure/http-status';
import { sendReadingTexts } from '#source/infrastructure/reading-texts';
import { DOCUMENTS_PATH, READING_TEXTS_PATH } from '#source/infrastructure/wire-format';

export function handleDocument(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  if (request.method === 'PUT') {
    const id = pathname.slice(DOCUMENTS_PATH.length + 1);
    return changeDocumentLevel(environment, request, id, email);
  } else if (request.method === 'GET' && pathname === READING_TEXTS_PATH) {
    return sendReadingTexts(environment, request, email);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}
