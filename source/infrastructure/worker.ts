import type { AllowedPerson } from '#source/infrastructure/api';
import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { SessionEndedError } from '#source/errors/session-ended-error';
import { isGuestProfile } from '#source/infrastructure/access-profile';
import { isWorkerFile } from '#source/infrastructure/access-rules';
import { handleApiRequest } from '#source/infrastructure/api';
import { sendCalendar } from '#source/infrastructure/calendar-feed';
import { isDocumentFileOpen } from '#source/infrastructure/documents';
import { guestFile } from '#source/infrastructure/guest-files';
import { guestPage } from '#source/infrastructure/guest-page';
import { guestSessionSeconds } from '#source/infrastructure/guest-session';
import { HttpStatus } from '#source/infrastructure/http-status';
import { isAccessConfigured, lastSignIn, signedVisitor } from '#source/infrastructure/identity';
import { withKeySummaries } from '#source/infrastructure/key-summaries';
import { failurePage, refusalPage, sessionEndedPage } from '#source/infrastructure/refusal-page';
import { withRequestMemory } from '#source/infrastructure/request-memory';
import { failureResponse } from '#source/infrastructure/responses';
import { runSchedule } from '#source/infrastructure/schedule';
import { keepServerFailure, serverScreen } from '#source/infrastructure/site-failures';
import { pageWithAnswers } from '#source/infrastructure/start-answers';
import { accessProfileOf } from '#source/infrastructure/stored-profiles';
import { CALENDAR_PATH, EMAIL_NEWS_PATH } from '#source/infrastructure/wire-format';

const API_PREFIX = '/api/';
const GUEST_PATH = '/guest/';
const HOME_PATH = '/';
const LOST_STATUS: number = HttpStatus.NOT_FOUND;
const ODD_PATH_PATTERN = /%|\/\//u;
const PAGE_TYPE = 'text/html';
const worker = {
  fetch: async (request: Request, bindings: Environment): Promise<Response> => {
    const environment = withRequestMemory(withKeySummaries(bindings));
    const { pathname } = new URL(request.url);
    if (pathname === CALENDAR_PATH) {
      return sendCalendar(environment, request);
    }
    const isApi = pathname.startsWith(API_PREFIX);
    try {
      const person = await allowedPerson(environment, request);
      return isApi
        ? await handleApiRequest(environment, request, pathname, person)
        : await sitePage(environment, request, pathname, person);
    } catch (error) {
      if (error instanceof RefusalError) {
        return isApi
          ? failureResponse(error.message, error.status)
          : closedPage(error, request.url);
      }
      await keepServerFailure(environment, error, serverScreen(pathname));
      return isApi ? failureResponse(copy.text.failure, HttpStatus.FAILURE) : failurePage();
    }
  },
  scheduled: async ({ scheduledTime }: ScheduledRun, bindings: Environment): Promise<void> => {
    const environment = withKeySummaries(bindings);
    try {
      await runSchedule(environment, new Date(scheduledTime));
    } catch (error) {
      await keepServerFailure(environment, error, EMAIL_NEWS_PATH);
    }
  },
};

async function allowedPerson(environment: Environment, request: Request): Promise<AllowedPerson> {
  if (!isAccessConfigured(environment)) {
    throw new RefusalError(HttpStatus.OUT_OF_SERVICE, copy.access.preparation);
  }
  const visitor = await signedVisitor(environment, request);
  if (visitor == null) {
    throw new RefusalError(HttpStatus.UNAUTHORIZED, copy.text.unauthorized);
  }
  const { email, endsAt } = visitor;
  const profile = await accessProfileOf(environment, email);
  if (profile == null) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.refusedTitle);
  }
  if (!isGuestProfile(profile)) {
    return { email, endsAt, profile, signedInAt: visitor.signedInAt };
  }
  const signedInAt = await lastSignIn(environment, request, visitor);
  if (guestSessionSeconds(signedInAt) === 0) {
    throw new SessionEndedError();
  }
  return { email, endsAt, profile, signedInAt };
}

function closedPage(error: RefusalError, address: string): Response {
  return error instanceof SessionEndedError
    ? sessionEndedPage(new URL(HOME_PATH, address))
    : refusalPage(error.status);
}

async function familyFile(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  const isClosed =
    ODD_PATH_PATTERN.test(pathname) ||
    isWorkerFile(pathname) ||
    !(await isDocumentFileOpen(environment, pathname, email));
  return isClosed
    ? new Response(null, { status: HttpStatus.NOT_FOUND })
    : environment.ASSETS.fetch(request);
}

function isNavigation({ headers, method }: Request): boolean {
  return method === 'GET' && (headers.get('accept') ?? '').includes(PAGE_TYPE);
}

async function sitePage(
  environment: Environment,
  request: Request,
  pathname: string,
  person: AllowedPerson,
): Promise<Response> {
  const isGuest = isGuestProfile(person.profile);
  if (!isGuest && pathname === GUEST_PATH) {
    return guestPage(environment, request);
  }
  if (!isGuest && request.method === 'GET' && pathname === HOME_PATH) {
    return pageWithAnswers(environment, request, person);
  }
  const response = await (isGuest
    ? guestFile(environment, request, pathname)
    : familyFile(environment, request, pathname, person.email));
  const isLost = response.status === LOST_STATUS && pathname !== HOME_PATH;
  return isLost && isNavigation(request)
    ? new Response(null, { headers: { location: HOME_PATH }, status: HttpStatus.REDIRECT })
    : response;
}

export default worker;

type ScheduledRun = { scheduledTime: number };
