import type { SignedVisitor } from '#source/infrastructure/access-token';
import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { hasAdministratorToken, requireAdministrator } from '#source/infrastructure/access';
import {
  allowEmail,
  blockEmail,
  changeEmail,
  isAccessAdministrator,
  isSoleAdministrator,
  linkedPersonId,
  listAccessEmails,
} from '#source/infrastructure/access-emails';
import { AccessKind, isGuestKind } from '#source/infrastructure/access-kind';
import { receiveAttachment, sendAttachment } from '#source/infrastructure/attachments';
import {
  chooseEmailNews,
  sendTestEmail,
  showEmailNews,
} from '#source/infrastructure/email-news/email-news-routes';
import { guestSessionSeconds } from '#source/infrastructure/guest-session';
import { HttpStatus } from '#source/infrastructure/http-status';
import { decodedText } from '#source/infrastructure/json-values';
import { listNotifications } from '#source/infrastructure/notifications';
import { listOwnSuggestions, replyToQuestion } from '#source/infrastructure/own-suggestions';
import { handlePersonPhotos } from '#source/infrastructure/person-photos';
import { markAllNotifications, markNotification } from '#source/infrastructure/read-notifications';
import { listResearch, receiveFind } from '#source/infrastructure/research';
import { successResponse } from '#source/infrastructure/responses';
import {
  deleteSuggestion,
  listSuggestions,
  receiveSuggestion,
  reviewSuggestion,
} from '#source/infrastructure/suggestions';
import {
  listTreeChanges,
  listTreeHistory,
  markTreeChange,
  receiveTreeChange,
} from '#source/infrastructure/tree-changes';
import { recordVisit } from '#source/infrastructure/visits';
import {
  ATTACHMENTS_PATH,
  EMAIL_NEWS_PATH,
  NOTIFICATIONS_PATH,
  OWN_SUGGESTIONS_PATH,
  PERSON_PHOTOS_PATH,
  RECORD_PATH_PATTERN,
  RESEARCH_PATH,
  SUGGESTIONS_PATH,
  TREE_CHANGES_PATH,
  TREE_HISTORY_PATH,
} from '#source/infrastructure/wire-format';

export const ACCESS_EMAILS_PATH = '/api/access-emails';
const ACCESS_PATH = '/api/access';
const EMAIL_NEWS_TEST_PATH = `${EMAIL_NEWS_PATH}/test`;
const READ_PATH = `${NOTIFICATIONS_PATH}/read`;
const READ_ALL_PATH = `${NOTIFICATIONS_PATH}/read-all`;

export async function handleApiRequest(
  environment: Environment,
  request: Request,
  pathname: string,
  person: AllowedPerson,
): Promise<Response> {
  const { email, kind, signedInAt } = person;
  const route = `${request.method} ${pathname}`;
  if (route === `GET ${ACCESS_PATH}`) {
    await recordVisit(environment, person);
  }
  if (isGuestKind(kind)) {
    return handleGuest(request, pathname, signedInAt);
  }
  const isAdministrator = isAccessAdministrator(environment, email);
  switch (route) {
    case `GET ${ACCESS_PATH}`:
      return successResponse({
        canManageAccess: isAdministrator,
        isSoleAdministrator: isSoleAdministrator(environment, email),
        kind,
        personId: await linkedPersonId(environment, email),
      });
    case `GET ${TREE_CHANGES_PATH}`:
      return listTreeChanges(environment, email);
    case `POST ${ATTACHMENTS_PATH}`:
      return receiveAttachment(environment, request);
    case `POST ${SUGGESTIONS_PATH}`:
      return receiveSuggestion(environment, request, email);
  }
  return handleMember(environment, request, pathname, email);
}

function handleAccessEmails(
  environment: Environment,
  request: Request,
  pathname: string,
  administrator: string,
): Promise<Response> {
  const listed = decodedText(pathname.slice(ACCESS_EMAILS_PATH.length + 1)) ?? '';
  switch (`${request.method} ${String(listed.length > 0)}`) {
    case 'DELETE true':
      return blockEmail(environment, listed);
    case 'GET false':
      return listAccessEmails(environment);
    case 'PATCH true':
      return changeEmail(environment, request, listed);
    case 'POST false':
      return allowEmail(environment, request, administrator);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

async function handleAdministration(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  if (!isAccessAdministrator(environment, email)) {
    await requireAdministrator(environment, request);
    return handleReview(environment, request, pathname, email);
  }
  return pathname.startsWith(ACCESS_EMAILS_PATH)
    ? handleAccessEmails(environment, request, pathname, email)
    : handleReview(environment, request, pathname, email);
}

function handleEmailNews(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  switch (`${request.method} ${pathname}`) {
    case `GET ${EMAIL_NEWS_PATH}`:
      return showEmailNews(environment, email);
    case `POST ${EMAIL_NEWS_PATH}`:
      return chooseEmailNews(environment, request, email);
    case `POST ${EMAIL_NEWS_TEST_PATH}`:
      return sendTestEmail(environment, request, email);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

function handleGuest(request: Request, pathname: string, signedInAt: number): Response {
  if (request.method === 'GET' && pathname === ACCESS_PATH) {
    return successResponse({
      canManageAccess: false,
      kind: AccessKind.GUEST,
      personId: null,
      sessionSeconds: guestSessionSeconds(signedInAt),
    });
  }
  throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.guestRefused);
}

function handleMember(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  if (pathname.startsWith(EMAIL_NEWS_PATH)) {
    return handleEmailNews(environment, request, pathname, email);
  }
  if (pathname.startsWith(NOTIFICATIONS_PATH)) {
    return handleNotifications(environment, request, pathname, email);
  }
  if (pathname.startsWith(OWN_SUGGESTIONS_PATH)) {
    return handleOwnSuggestions(environment, request, pathname, email);
  }
  if (pathname.startsWith(PERSON_PHOTOS_PATH)) {
    return handlePersonPhotos(environment, request, pathname, email);
  }
  return handleAdministration(environment, request, pathname, email);
}

async function handleNotifications(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  switch (`${request.method} ${pathname}`) {
    case `GET ${NOTIFICATIONS_PATH}`:
      return listNotifications(
        environment,
        email,
        isAccessAdministrator(environment, email) ||
          (await hasAdministratorToken(environment, request)),
      );
    case `POST ${READ_ALL_PATH}`:
      return markAllNotifications(environment, request, email);
    case `POST ${READ_PATH}`:
      return markNotification(environment, request, email);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

function handleOwnSuggestions(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  const id = RECORD_PATH_PATTERN.exec(pathname)?.at(-1);
  if (request.method === 'GET' && pathname === OWN_SUGGESTIONS_PATH) {
    return listOwnSuggestions(environment, email);
  } else if (request.method === 'POST' && id != null) {
    return replyToQuestion(environment, request, id, email);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

function handleReview(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  const [, path = pathname, id = ''] = RECORD_PATH_PATTERN.exec(pathname) ?? [];
  const route = `${request.method} ${path} ${String(id.length > 0)}`;
  switch (route) {
    case `DELETE ${SUGGESTIONS_PATH} true`:
      return deleteSuggestion(environment, id);
    case `GET ${ATTACHMENTS_PATH} true`:
      return sendAttachment(environment, id);
    case `GET ${RESEARCH_PATH} false`:
      return listResearch(environment);
    case `GET ${SUGGESTIONS_PATH} false`:
      return listSuggestions(environment, email);
    case `PATCH ${SUGGESTIONS_PATH} true`:
      return reviewSuggestion(environment, request, id, email);
    case `POST ${RESEARCH_PATH} true`:
      return receiveFind(environment, request, id, email);
  }
  return handleTree(environment, request, { email, id, route });
}

function handleTree(
  environment: Environment,
  request: Request,
  { email, id, route }: TreeRoute,
): Promise<Response> {
  switch (route) {
    case `GET ${TREE_HISTORY_PATH} false`:
      return listTreeHistory(environment);
    case `PATCH ${TREE_CHANGES_PATH} true`:
      return markTreeChange(environment, request, id, email);
    case `POST ${TREE_CHANGES_PATH} false`:
      return receiveTreeChange(environment, request, email);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

type AccessRole = { kind: AccessKind };

export type AllowedPerson = AccessRole & SignedVisitor;

type TreeRoute = { email: string; id: string; route: string };
