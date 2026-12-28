import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { isAllowedIn } from '#source/infrastructure/access-emails';
import { handleApiRequest } from '#source/infrastructure/api';
import { logFailure } from '#source/infrastructure/failure-log';
import { HttpStatus } from '#source/infrastructure/http-status';
import { isAccessConfigured, visitorEmail } from '#source/infrastructure/identity';
import { refusalPage } from '#source/infrastructure/refusal-page';
import { failureResponse } from '#source/infrastructure/responses';

const API_PREFIX = '/api/';
const worker = {
  fetch: async (request: Request, environment: Environment): Promise<Response> => {
    const { pathname } = new URL(request.url);
    const isApi = pathname.startsWith(API_PREFIX);
    try {
      const email = await allowedVisitor(environment, request);
      return isApi
        ? await handleApiRequest(environment, request, pathname, email)
        : await environment.ASSETS.fetch(request);
    } catch (error) {
      if (error instanceof RefusalError) {
        return isApi ? failureResponse(error.message, error.status) : refusalPage(error.status);
      }
      logFailure(error);
      return isApi
        ? failureResponse(copy.text.failure, HttpStatus.FAILURE)
        : refusalPage(HttpStatus.OUT_OF_SERVICE);
    }
  },
};

async function allowedVisitor(environment: Environment, request: Request): Promise<string> {
  if (!isAccessConfigured(environment)) {
    throw new RefusalError(HttpStatus.OUT_OF_SERVICE, copy.access.preparation);
  }
  const email = await visitorEmail(environment, request);
  if (email == null) {
    throw new RefusalError(HttpStatus.UNAUTHORIZED, copy.text.unauthorized);
  }
  if (!(await isAllowedIn(environment, email))) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.refusedTitle);
  }
  return email;
}

export default worker;
