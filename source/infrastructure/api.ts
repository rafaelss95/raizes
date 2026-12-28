import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { requireAdministrator } from '#source/infrastructure/access';
import { receiveAttachment, sendAttachment } from '#source/infrastructure/attachments';
import { HttpStatus } from '#source/infrastructure/http-status';
import {
  deleteSuggestion,
  listSuggestions,
  receiveSuggestion,
  reviewSuggestion,
} from '#source/infrastructure/suggestions';

const ATTACHMENTS_PATH = '/api/anexos';
export const SUGGESTIONS_PATH = '/api/sugestoes';
const RECORD_PATH_PATTERN = /^(\/api\/(?:anexos|sugestoes))\/([A-Za-z0-9_-]{1,40})$/u;

export async function handleApiRequest(
  environment: Environment,
  request: Request,
  pathname: string,
): Promise<Response> {
  switch (`${request.method} ${pathname}`) {
    case `POST ${ATTACHMENTS_PATH}`:
      return receiveAttachment(environment, request);
    case `POST ${SUGGESTIONS_PATH}`:
      return receiveSuggestion(environment, request);
  }
  await requireAdministrator(environment, request);
  const [, path = pathname, id = ''] = RECORD_PATH_PATTERN.exec(pathname) ?? [];
  switch (`${request.method} ${path} ${String(id.length > 0)}`) {
    case `DELETE ${SUGGESTIONS_PATH} true`:
      return deleteSuggestion(environment, id);
    case `GET ${ATTACHMENTS_PATH} true`:
      return sendAttachment(environment, id);
    case `GET ${SUGGESTIONS_PATH} false`:
      return listSuggestions(environment);
    case `PATCH ${SUGGESTIONS_PATH} true`:
      return reviewSuggestion(environment, request, id);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}
