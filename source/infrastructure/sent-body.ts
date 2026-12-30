import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { HttpStatus } from '#source/infrastructure/http-status';
import { parsedJson } from '#source/infrastructure/json-values';

const JSON_TYPE = 'application/json';

export async function sentBody(request: Request): Promise<unknown> {
  const mediaType = (request.headers.get('content-type') ?? '').toLowerCase();
  if (!mediaType.startsWith(JSON_TYPE)) {
    throw new RefusalError(HttpStatus.WRONG_KIND, copy.text.invalidSubmission);
  }
  const body = parsedJson(await request.text());
  if (body == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  return body;
}
