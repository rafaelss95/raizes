import type { SignedVisitor } from '#source/infrastructure/access-token';
import type { Administrator } from '#source/infrastructure/administrators';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { SwitchName } from '#source/infrastructure/profile-permissions';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { hasAdministratorToken, requireAdministrator } from '#source/infrastructure/access';
import {
  allowEmail,
  blockEmail,
  changeEmail,
  listAccessEmails,
} from '#source/infrastructure/access-emails';
import {
  AccessProfile,
  isGuestProfile,
  isOwnerProfile,
} from '#source/infrastructure/access-profile';
import { administratorOf, isOwnerAlone, ownerRights } from '#source/infrastructure/administrators';
import { receiveAttachment } from '#source/infrastructure/attachments';
import { changeDocumentLevel, listDocuments } from '#source/infrastructure/documents';
import {
  chooseEmailNews,
  sendTestEmail,
  showEmailNews,
} from '#source/infrastructure/email-news/email-news-routes';
import { listUpdates } from '#source/infrastructure/family-updates';
import { guestSessionSeconds } from '#source/infrastructure/guest-session';
import { HttpStatus } from '#source/infrastructure/http-status';
import { decodedText } from '#source/infrastructure/json-values';
import { listNotifications } from '#source/infrastructure/notifications';
import { listOwnSuggestions, replyToQuestion } from '#source/infrastructure/own-suggestions';
import { isOwner } from '#source/infrastructure/owners';
import { handlePersonPhotos } from '#source/infrastructure/person-photos';
import { closedPermissions } from '#source/infrastructure/profile-permissions';
import { markAllNotifications, markNotification } from '#source/infrastructure/read-notifications';
import { listResearch, receiveFind } from '#source/infrastructure/research';
import { successResponse } from '#source/infrastructure/responses';
import { sendReviewedFile } from '#source/infrastructure/reviewed-files';
import {
  changeProfile,
  linkedPersonId,
  permissionsOf,
} from '#source/infrastructure/stored-profiles';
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
  ACCESS_PATH,
  ACCESS_PROFILES_PATH,
  ATTACHMENTS_PATH,
  DOCUMENTS_PATH,
  EMAIL_NEWS_PATH,
  NOTIFICATIONS_PATH,
  OWN_SUGGESTIONS_PATH,
  PERSON_PHOTOS_PATH,
  RECORD_PATH_PATTERN,
  RESEARCH_PATH,
  SUGGESTIONS_PATH,
  TREE_CHANGES_PATH,
  TREE_HISTORY_PATH,
  UPDATES_PATH,
} from '#source/infrastructure/wire-format';

export const ACCESS_EMAILS_PATH = '/api/access-emails';
const EMAIL_NEWS_TEST_PATH = `${EMAIL_NEWS_PATH}/test`;
const READ_PATH = `${NOTIFICATIONS_PATH}/read`;
const READ_ALL_PATH = `${NOTIFICATIONS_PATH}/read-all`;
const routePermissions = new Map<string, SwitchName>([
  [ATTACHMENTS_PATH, 'canReview'],
  [RESEARCH_PATH, 'canReview'],
  [SUGGESTIONS_PATH, 'canReview'],
  [TREE_CHANGES_PATH, 'canEdit'],
  [TREE_HISTORY_PATH, 'canSeeHistory'],
]);

export async function handleApiRequest(
  environment: Environment,
  request: Request,
  pathname: string,
  person: AllowedPerson,
): Promise<Response> {
  const { email, profile, signedInAt } = person;
  const route = `${request.method} ${pathname}`;
  if (route === `GET ${ACCESS_PATH}`) {
    await recordVisit(environment, person);
  }
  if (isGuestProfile(profile)) {
    return handleGuest(request, pathname, signedInAt);
  }
  switch (route) {
    case `GET ${ACCESS_PATH}`:
      return showRole(environment, person);
    case `GET ${DOCUMENTS_PATH}`:
      return listDocuments(environment, email);
    case `GET ${TREE_CHANGES_PATH}`:
      return listTreeChanges(environment, email);
    case `GET ${UPDATES_PATH}`:
      return listUpdates(environment, email);
    case `POST ${ATTACHMENTS_PATH}`:
      await requirePermission(environment, email, 'canSend', 'canReview');
      return receiveAttachment(environment, request);
    case `POST ${SUGGESTIONS_PATH}`:
      await requirePermission(environment, email, 'canSend');
      return receiveSuggestion(environment, request, email);
  }
  return handleMember(environment, request, pathname, email);
}

async function administratorFor(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Administrator> {
  const administrator = await administratorOf(environment, email);
  if (administrator != null && isOwnerProfile(administrator.profile)) {
    return administrator;
  }
  if (administrator == null || (await hasAdministratorToken(environment, request))) {
    await requireAdministrator(environment, request);
    return ownerRights(email);
  }
  return administrator;
}

function handleAccessEmails(
  environment: Environment,
  request: Request,
  pathname: string,
  owner: string,
): Promise<Response> {
  const listed = decodedText(pathname.slice(ACCESS_EMAILS_PATH.length + 1)) ?? '';
  switch (`${request.method} ${String(listed.length > 0)}`) {
    case 'DELETE true':
      return blockEmail(environment, listed, owner);
    case 'GET false':
      return listAccessEmails(environment);
    case 'PATCH true':
      return changeEmail(environment, request, listed, owner);
    case 'POST false':
      return allowEmail(environment, request, owner);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

async function handleAdministration(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  if ([ACCESS_EMAILS_PATH, ACCESS_PROFILES_PATH].some((path) => pathname.startsWith(path))) {
    if (!isOwner(environment, email)) {
      throw new RefusalError(HttpStatus.UNAUTHORIZED, copy.text.unauthorized);
    }
    return pathname.startsWith(ACCESS_PROFILES_PATH)
      ? handleProfiles(environment, request, pathname, email)
      : handleAccessEmails(environment, request, pathname, email);
  }
  const administrator = await administratorFor(environment, request, email);
  return handleReview(environment, request, pathname, administrator);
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
      permissions: closedPermissions,
      personId: null,
      profile: AccessProfile.GUEST,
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
  if (request.method === 'PUT' && pathname.startsWith(`${DOCUMENTS_PATH}/`)) {
    const id = pathname.slice(DOCUMENTS_PATH.length + 1);
    return changeDocumentLevel(environment, request, id, email);
  }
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
        (await hasAdministratorToken(environment, request))
          ? ownerRights(email)
          : await administratorOf(environment, email),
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

function handleProfiles(
  environment: Environment,
  request: Request,
  pathname: string,
  owner: string,
): Promise<Response> {
  if (request.method === 'PUT') {
    const name = pathname.slice(ACCESS_PROFILES_PATH.length + 1);
    return changeProfile(environment, request, name, owner);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

function handleReview(
  environment: Environment,
  request: Request,
  pathname: string,
  administrator: Administrator,
): Promise<Response> {
  const [, path = pathname, id = ''] = RECORD_PATH_PATTERN.exec(pathname) ?? [];
  const route = `${request.method} ${path} ${String(id.length > 0)}`;
  requireRoute(path, administrator);
  switch (route) {
    case `DELETE ${SUGGESTIONS_PATH} true`:
      return deleteSuggestion(environment, id, administrator);
    case `GET ${ATTACHMENTS_PATH} true`:
      return sendReviewedFile(environment, id, administrator);
    case `GET ${RESEARCH_PATH} false`:
      return listResearch(environment, administrator);
    case `GET ${SUGGESTIONS_PATH} false`:
      return listSuggestions(environment, administrator);
    case `PATCH ${SUGGESTIONS_PATH} true`:
      return reviewSuggestion(environment, request, id, administrator);
    case `POST ${RESEARCH_PATH} true`:
      return receiveFind(environment, request, id, administrator);
  }
  return handleTree(environment, request, { administrator, id, route });
}

function handleTree(
  environment: Environment,
  request: Request,
  { administrator, id, route }: TreeRoute,
): Promise<Response> {
  switch (route) {
    case `GET ${TREE_HISTORY_PATH} false`:
      return listTreeHistory(environment, administrator);
    case `PATCH ${TREE_CHANGES_PATH} true`:
      return markTreeChange(environment, request, id, administrator);
    case `POST ${TREE_CHANGES_PATH} false`:
      return receiveTreeChange(environment, request, administrator);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

async function requirePermission(
  environment: Environment,
  email: string,
  ...names: ReadonlyArray<SwitchName>
): Promise<void> {
  const permissions = await permissionsOf(environment, email);
  if (!names.some((name) => permissions[name])) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.profileRefusal);
  }
}

function requireRoute(path: string, { permissions }: Administrator): void {
  const needed = routePermissions.get(path);
  if (needed != null && !permissions[needed]) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.profileRefusal);
  }
}

async function showRole(
  environment: Environment,
  { email, profile }: AllowedPerson,
): Promise<Response> {
  return successResponse({
    isSoleAdministrator: isOwnerProfile(profile) && (await isOwnerAlone(environment)),
    permissions: await permissionsOf(environment, email),
    personId: await linkedPersonId(environment, email),
    profile,
  });
}

type AccessRole = { profile: AccessProfile };

export type AllowedPerson = AccessRole & SignedVisitor;

type TreeRoute = { administrator: Administrator; id: string; route: string };
