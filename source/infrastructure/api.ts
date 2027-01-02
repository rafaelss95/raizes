import type { SignedVisitor } from '#source/infrastructure/access-token';
import type { Administrator } from '#source/infrastructure/administrators';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { SwitchName } from '#source/infrastructure/profile-permissions';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import {
  AccessProfile,
  isGuestProfile,
  isOwnerProfile,
} from '#source/infrastructure/access-profile';
import { handleAccess, isAccessPath } from '#source/infrastructure/access-routes';
import { administratorOf, isOwnerAlone } from '#source/infrastructure/administrators';
import { receiveAttachment } from '#source/infrastructure/attachments';
import { handleBackups } from '#source/infrastructure/backups/backup-routes';
import { handleCalendarLink } from '#source/infrastructure/calendar-routes';
import { handleDocumentPictures } from '#source/infrastructure/document-pictures';
import { handleDocument } from '#source/infrastructure/document-routes';
import { listDocuments } from '#source/infrastructure/documents';
import {
  chooseEmailNews,
  sendTestEmail,
  showEmailNews,
} from '#source/infrastructure/email-news/email-news-routes';
import { listUpdates } from '#source/infrastructure/family-updates';
import { guestTexts } from '#source/infrastructure/guest-page';
import { guestSessionSeconds } from '#source/infrastructure/guest-session';
import { HttpStatus } from '#source/infrastructure/http-status';
import { listNotifications } from '#source/infrastructure/notifications';
import { listOwnSuggestions, replyToQuestion } from '#source/infrastructure/own-suggestions';
import { isOwner } from '#source/infrastructure/owners';
import { handlePersonPhotos, showPersonPhotos } from '#source/infrastructure/person-photos';
import { closedPermissions } from '#source/infrastructure/profile-permissions';
import { markAllNotifications, markNotification } from '#source/infrastructure/read-notifications';
import {
  listRecollectionReplies,
  receiveRecollectionReply,
} from '#source/infrastructure/recollections';
import { listResearch, receiveFind } from '#source/infrastructure/research';
import { showResearchJournal } from '#source/infrastructure/research-journal';
import { handleResearchRequests } from '#source/infrastructure/research-requests';
import { successResponse } from '#source/infrastructure/responses';
import { sendReviewedFile } from '#source/infrastructure/reviewed-files';
import { handleSiteFailures, receiveFailure } from '#source/infrastructure/site-failures';
import {
  chosenBranchesOf,
  linkedPersonId,
  permissionsOf,
} from '#source/infrastructure/stored-profiles';
import {
  deleteSuggestion,
  listSuggestions,
  receiveSuggestion,
  reviewSuggestion,
} from '#source/infrastructure/suggestions';
import { hasSeenTour, markTour } from '#source/infrastructure/tour';
import { listTreeAlerts, settleTreeAlert } from '#source/infrastructure/tree-alerts';
import {
  listTreeChanges,
  listTreeHistory,
  markTreeChange,
  receiveTreeChange,
} from '#source/infrastructure/tree-changes';
import { recordVisit } from '#source/infrastructure/visits';
import { showWeekSummary } from '#source/infrastructure/week-summary/week-summary-route';
import {
  ACCESS_PATH,
  ATTACHMENTS_PATH,
  BACKUPS_PATH,
  CALENDAR_LINK_PATH,
  DOCUMENT_PICTURES_PATH,
  DOCUMENTS_PATH,
  GUEST_TEXTS_PATH,
  EMAIL_NEWS_PATH,
  NOTIFICATIONS_PATH,
  OWN_SUGGESTIONS_PATH,
  PERSON_PHOTOS_PATH,
  RECOLLECTIONS_PATH,
  RECORD_PATH_PATTERN,
  RESEARCH_JOURNAL_PATH,
  RESEARCH_PATH,
  RESEARCH_REQUESTS_PATH,
  SITE_FAILURES_PATH,
  SUGGESTIONS_PATH,
  TOUR_PATH,
  TREE_ALERTS_PATH,
  TREE_CHANGES_PATH,
  TREE_HISTORY_PATH,
  UPDATES_PATH,
  WEEK_SUMMARY_PATH,
} from '#source/infrastructure/wire-format';

const EMAIL_NEWS_TEST_PATH = `${EMAIL_NEWS_PATH}/test`;
const READ_PATH = `${NOTIFICATIONS_PATH}/read`;
const READ_ALL_PATH = `${NOTIFICATIONS_PATH}/read-all`;
const routePermissions = new Map<string, SwitchName>([
  [ATTACHMENTS_PATH, 'canReview'],
  [RESEARCH_PATH, 'canReview'],
  [SUGGESTIONS_PATH, 'canReview'],
  [TREE_ALERTS_PATH, 'canEdit'],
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
  const answer = await everyoneAnswer(environment, request, route, email);
  if (answer != null) {
    return answer;
  }
  if (isGuestProfile(profile)) {
    return handleGuest(environment, request, pathname, {
      hasSeenTour: await hasSeenTour(environment, email),
      sessionSeconds: guestSessionSeconds(signedInAt),
    });
  }
  return handleMemberRoute(environment, request, pathname, person);
}

function everyoneAnswer(
  environment: Environment,
  request: Request,
  route: string,
  email: string,
): Promise<Response> | null {
  switch (route) {
    case `GET ${GUEST_TEXTS_PATH}`:
      return guestTexts(environment, request);
    case `POST ${SITE_FAILURES_PATH}`:
      return receiveFailure(environment, request);
    case `POST ${TOUR_PATH}`:
      return markTour(environment, email);
  }
  return null;
}

async function administratorFor(environment: Environment, email: string): Promise<Administrator> {
  const administrator = await administratorOf(environment, email);
  if (administrator == null) {
    throw new RefusalError(HttpStatus.UNAUTHORIZED, copy.text.unauthorized);
  }
  return administrator;
}

async function handleAdministration(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  if (isAccessPath(pathname)) {
    return handleAccess(environment, request, pathname, email);
  }
  if (pathname.startsWith(BACKUPS_PATH)) {
    if (!isOwner(environment, email)) {
      throw new RefusalError(HttpStatus.UNAUTHORIZED, copy.text.unauthorized);
    }
    return handleBackups(environment, request, pathname);
  }
  if (request.method === 'GET' && pathname === WEEK_SUMMARY_PATH) {
    return showWeekSummary(environment, email);
  }
  if (pathname === RESEARCH_REQUESTS_PATH) {
    return handleResearchRequests(environment, request, email);
  }
  const administrator = await administratorFor(environment, email);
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

function handleGuest(
  environment: Environment,
  request: Request,
  pathname: string,
  state: GuestState,
): Promise<Response> | Response {
  if (request.method === 'GET' && pathname === ACCESS_PATH) {
    return successResponse({
      permissions: closedPermissions,
      personId: null,
      profile: AccessProfile.GUEST,
      ...state,
    });
  } else if (request.method === 'GET' && pathname.startsWith(PERSON_PHOTOS_PATH)) {
    return showPersonPhotos(environment, request, pathname);
  }
  throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.guestRefused);
}

function handleMember(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  if (pathname.startsWith(`${DOCUMENTS_PATH}/`)) {
    return handleDocument(environment, request, pathname, email);
  }
  if (pathname === CALENDAR_LINK_PATH) {
    return handleCalendarLink(environment, request, email);
  }
  if (pathname.startsWith(`${DOCUMENT_PICTURES_PATH}/`)) {
    return handleDocumentPictures(environment, request, pathname, email);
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
  if (pathname.startsWith(SITE_FAILURES_PATH)) {
    return handleSiteFailures(environment, request, pathname, email);
  }
  return handleAdministration(environment, request, pathname, email);
}

async function handleMemberRoute(
  environment: Environment,
  request: Request,
  pathname: string,
  person: AllowedPerson,
): Promise<Response> {
  const { email } = person;
  switch (`${request.method} ${pathname}`) {
    case `GET ${ACCESS_PATH}`:
      return showRole(environment, person);
    case `GET ${DOCUMENTS_PATH}`:
      return listDocuments(environment, email);
    case `GET ${RECOLLECTIONS_PATH}`:
      return listRecollectionReplies(environment, email);
    case `GET ${RESEARCH_JOURNAL_PATH}`:
      return showResearchJournal(environment, email);
    case `GET ${TREE_CHANGES_PATH}`:
      return listTreeChanges(environment, email);
    case `GET ${UPDATES_PATH}`:
      return listUpdates(environment, email);
    case `POST ${ATTACHMENTS_PATH}`:
      await requirePermission(environment, email, 'canSend', 'canReview');
      return receiveAttachment(environment, request);
    case `POST ${RECOLLECTIONS_PATH}`:
      return receiveRecollectionReply(environment, request, email);
    case `POST ${SUGGESTIONS_PATH}`:
      await requirePermission(environment, email, 'canSend');
      return receiveSuggestion(environment, request, email);
  }
  return handleMember(environment, request, pathname, email);
}

async function handleNotifications(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  switch (`${request.method} ${pathname}`) {
    case `GET ${NOTIFICATIONS_PATH}`:
      return listNotifications(environment, email, await administratorOf(environment, email));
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
    case `GET ${TREE_ALERTS_PATH} false`:
      return listTreeAlerts(environment, administrator);
    case `GET ${TREE_HISTORY_PATH} false`:
      return listTreeHistory(environment, administrator);
    case `PATCH ${TREE_ALERTS_PATH} true`:
      return settleTreeAlert(environment, request, id, administrator);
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
    branches: await chosenBranchesOf(environment, email),
    hasSeenTour: await hasSeenTour(environment, email),
    isSoleAdministrator: isOwnerProfile(profile) && (await isOwnerAlone(environment)),
    permissions: await permissionsOf(environment, email),
    personId: await linkedPersonId(environment, email),
    profile,
  });
}

type AccessRole = { profile: AccessProfile };

export type AllowedPerson = AccessRole & SignedVisitor;

type GuestState = { hasSeenTour: boolean; sessionSeconds: number };

type TreeRoute = { administrator: Administrator; id: string; route: string };
