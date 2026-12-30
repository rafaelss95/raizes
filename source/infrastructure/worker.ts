import type { AllowedPerson } from '#source/infrastructure/api';
import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { accessKindOf } from '#source/infrastructure/access-emails';
import { isGuestKind } from '#source/infrastructure/access-kind';
import { handleApiRequest } from '#source/infrastructure/api';
import { sendEmailNews } from '#source/infrastructure/email-news/send-email-news';
import { logFailure } from '#source/infrastructure/failure-log';
import { guestFile } from '#source/infrastructure/guest-files';
import { HttpStatus } from '#source/infrastructure/http-status';
import { isAccessConfigured, visitorEmail } from '#source/infrastructure/identity';
import { refusalPage } from '#source/infrastructure/refusal-page';
import { failureResponse } from '#source/infrastructure/responses';

const API_PREFIX = '/api/';
const HOME_PATH = '/';
const LOST_STATUS: number = HttpStatus.NOT_FOUND;
const PAGE_TYPE = 'text/html';
const worker = {
  fetch: async (request: Request, environment: Environment): Promise<Response> => {
    const { pathname } = new URL(request.url);
    const isApi = pathname.startsWith(API_PREFIX);
    try {
      const person = await allowedPerson(environment, request);
      return isApi
        ? await handleApiRequest(environment, request, pathname, person)
        : await sitePage(environment, request, pathname, person);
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
  scheduled: async (_event: unknown, environment: Environment): Promise<void> => {
    await sendEmailNews(environment);
  },
};

async function allowedPerson(environment: Environment, request: Request): Promise<AllowedPerson> {
  if (!isAccessConfigured(environment)) {
    throw new RefusalError(HttpStatus.OUT_OF_SERVICE, copy.access.preparation);
  }
  const email = await visitorEmail(environment, request);
  if (email == null) {
    throw new RefusalError(HttpStatus.UNAUTHORIZED, copy.text.unauthorized);
  }
  const kind = await accessKindOf(environment, email);
  if (kind == null) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.refusedTitle);
  }
  return { email, kind };
}

function isNavigation({ headers, method }: Request): boolean {
  return method === 'GET' && (headers.get('accept') ?? '').includes(PAGE_TYPE);
}

async function sitePage(
  environment: Environment,
  request: Request,
  pathname: string,
  { kind }: AllowedPerson,
): Promise<Response> {
  const response = await (isGuestKind(kind)
    ? guestFile(environment, request, pathname)
    : environment.ASSETS.fetch(request));
  const isLost = response.status === LOST_STATUS && pathname !== HOME_PATH;
  return isLost && isNavigation(request)
    ? new Response(null, { headers: { location: HOME_PATH }, status: HttpStatus.REDIRECT })
    : response;
}

export default worker;
