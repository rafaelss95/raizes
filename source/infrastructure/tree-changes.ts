import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { StatusChange, TreeEntry } from '#source/client/tree-changes/change-types';
import type { ActiveEntry } from '#source/client/tree-changes/changed-family';
import type { Administrator } from '#source/infrastructure/administrators';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { StoredSuggestion } from '#source/infrastructure/stored-suggestions';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { activeEntries, undoneIds } from '#source/client/tree-changes/changed-family';
import { changeIdOrNull, treeChangeOrNull } from '#source/client/tree-changes/read-change';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { isOwnerProfile } from '#source/infrastructure/access-profile';
import { reachesEntry, reachesSuggestion } from '#source/infrastructure/administrators';
import { lockedIdsFor } from '#source/infrastructure/documents';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, valueAt } from '#source/infrastructure/json-values';
import { noteFrom } from '#source/infrastructure/own-suggestions';
import { peopleOfChange } from '#source/infrastructure/people-of-change';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { linkedPersonId } from '#source/infrastructure/stored-profiles';
import {
  foundSuggestion,
  storedSuggestions,
  withEvents,
} from '#source/infrastructure/stored-suggestions';
import {
  activeTreeChanges,
  allTreeEntries,
  storeTreeEntry,
} from '#source/infrastructure/stored-tree-changes';
import { storeSuggestionEvent } from '#source/infrastructure/suggestion-events';
import {
  SuggestionEventKind,
  SuggestionStatus,
  wireFields,
} from '#source/infrastructure/wire-format';

const SUGGESTION_ID_LENGTH = 40;

export async function listTreeChanges(environment: Environment, email: string): Promise<Response> {
  const active = await openEntries(environment, email, await activeTreeChanges(environment));
  return successResponse({ entries: active.map((entry) => entryFor(entry, email)) });
}

function entryFor(entry: ActiveEntry, email: string): ActiveEntry {
  const isOwn = entry.suggestedByEmail === email;
  return { ...entry, email: '', isOwn, suggestedByEmail: '' };
}

export async function listTreeHistory(
  environment: Environment,
  administrator: Administrator,
): Promise<Response> {
  const stored = await allTreeEntries(environment);
  const entries = await openEntries(environment, administrator.email, stored);
  return successResponse({ entries: historyFor(entries, administrator) });
}

export async function markTreeChange(
  environment: Environment,
  request: Request,
  id: string,
  administrator: Administrator,
): Promise<Response> {
  const { email } = administrator;
  const isUndone = valueAt(await sentBody(request), 'isUndone');
  if (typeof isUndone !== 'boolean') {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  const stored = await allTreeEntries(environment);
  const marked = stored.find((entry) => entry.id === id);
  if (marked == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.treeChangeNotFound);
  } else if (!canMark(marked, stored, administrator)) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.text.treeChangeOfAnother);
  } else if (undoneIds(stored).has(id) === isUndone) {
    return savedResponse(environment, stored, administrator);
  }
  const change: StatusChange = { changeId: id, kind: isUndone ? ChangeKind.UNDO : ChangeKind.REDO };
  const last = stored.at(-1)?.createdAt ?? '';
  const entry = await newEntry(environment, crypto.randomUUID(), email, last);
  const entries = await storeTreeEntry(environment, { ...entry, change });
  await tellSender(environment, marked, { email, isUndone });
  return savedResponse(environment, entries, administrator);
}

export async function receiveTreeChange(
  environment: Environment,
  request: Request,
  administrator: Administrator,
): Promise<Response> {
  const { email } = administrator;
  const body = await sentBody(request);
  const change = treeChangeOrNull(valueAt(body, 'change'));
  const id = changeIdOrNull(valueAt(body, 'id'));
  const suggestionId = cleanText(valueAt(body, 'suggestionId'), SUGGESTION_ID_LENGTH);
  const message = noteFrom(body);
  if (change == null || id == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  const suggestion =
    suggestionId.length === 0 ? null : await foundSuggestion(environment, suggestionId);
  requireReach(administrator, change, suggestion);
  const stored = await allTreeEntries(environment);
  const isStored = stored.some((entry) => entry.id === id);
  const entries = isStored
    ? stored
    : await storeTreeEntry(environment, {
        ...(await newEntry(environment, id, email, stored.at(-1)?.createdAt ?? '')),
        ...(suggestion != null && sentBy(suggestion)),
        change,
      });
  if (suggestion != null) {
    await answer(environment, suggestion, { email, kind: SuggestionEventKind.ADDED, message });
  }
  return savedResponse(environment, entries, administrator);
}

async function answer(
  environment: Environment,
  suggestion: StoredSuggestion,
  { email, kind, message }: Answer,
): Promise<void> {
  const isAdded = withEvents(suggestion)[wireFields.status] === SuggestionStatus.ADDED;
  if (isAdded !== (kind === SuggestionEventKind.ADDED)) {
    await storeSuggestionEvent(
      environment,
      { email, kind, message, suggestionId: idOf(suggestion) },
      suggestion.events,
    );
  }
}

function canMark(
  marked: TreeEntry,
  entries: ReadonlyArray<TreeEntry>,
  { email, profile, reaches }: Administrator,
): boolean {
  const steps = entries.filter(
    ({ change }) => 'changeId' in change && change.changeId === marked.id,
  );
  const last = steps.at(-1) ?? marked;
  const isNear = peopleOfChange(marked.change).every((id) => reaches(id));
  return isOwnerProfile(profile) || (isNear && marked.email === email && last.email === email);
}

function historyFor(
  entries: ReadonlyArray<TreeEntry>,
  administrator: Administrator,
): ReadonlyArray<TreeEntry> {
  const { email, permissions, profile } = administrator;
  if (isOwnerProfile(profile)) {
    return entries;
  } else if (!permissions.canSeeHistory) {
    return [];
  }
  const shownIds = new Set(
    entries.flatMap((entry) => (reachesEntry(administrator, entry) ? [entry.id] : [])),
  );
  return entries.flatMap((entry) => {
    const { change, id } = entry;
    const isShown = shownIds.has('changeId' in change ? change.changeId : id);
    return isShown
      ? [{ ...entry, email: entry.email === email ? email : '', suggestedByEmail: '' }]
      : [];
  });
}

function requireReach(
  administrator: Administrator,
  change: TreeEntry['change'],
  suggestion: StoredSuggestion | null,
): void {
  const isNear =
    peopleOfChange(change).every((personId) => administrator.reaches(personId)) &&
    (suggestion == null ||
      (administrator.permissions.canReview && reachesSuggestion(administrator, suggestion)));
  if (!isNear) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.otherBranch);
  }
}

async function openEntries<T extends TreeEntry>(
  environment: Environment,
  email: string,
  entries: ReadonlyArray<T>,
): Promise<ReadonlyArray<T>> {
  const lockedIds = await lockedIdsFor(environment, email);
  return entries.filter(
    ({ change }) => !('documentId' in change && lockedIds.has(change.documentId)),
  );
}

async function savedResponse(
  environment: Environment,
  stored: ReadonlyArray<TreeEntry>,
  administrator: Administrator,
): Promise<Response> {
  const { email } = administrator;
  const entries = await openEntries(environment, email, stored);
  return successResponse({
    active: activeEntries(entries).map((entry) => entryFor(entry, email)),
    entries: historyFor(entries, administrator),
  });
}

function idOf({ suggestion }: StoredSuggestion): string {
  return String(suggestion[wireFields.id]);
}

async function newEntry(
  environment: Environment,
  id: string,
  email: string,
  lastMoment: string,
): Promise<Omit<TreeEntry, 'change'>> {
  const last = instantOrNull(lastMoment)?.getTime() ?? 0;
  return {
    authorId: await linkedPersonId(environment, email),
    createdAt: new Date(Math.max(Date.now(), last + 1)).toISOString(),
    email,
    id,
    isOwn: false,
    suggestedBy: '',
    suggestedByEmail: '',
    suggestionId: '',
  };
}

function sentBy(stored: StoredSuggestion): Partial<TreeEntry> {
  const { suggestion } = stored;
  const author = suggestion[wireFields.author];
  const sender = suggestion[wireFields.senderEmail];
  return {
    suggestedBy: typeof author === 'string' ? author : '',
    suggestedByEmail: typeof sender === 'string' ? sender : '',
    suggestionId: idOf(stored),
  };
}

async function tellSender(
  environment: Environment,
  { suggestionId }: TreeEntry,
  { email, isUndone }: MarkedBy,
): Promise<void> {
  const suggestions = suggestionId.length === 0 ? [] : await storedSuggestions(environment);
  const suggestion = suggestions.find((other) => idOf(other) === suggestionId);
  if (suggestion != null) {
    const kind = isUndone ? SuggestionEventKind.REOPENED : SuggestionEventKind.ADDED;
    await answer(environment, suggestion, { email, kind, message: '' });
  }
}

type Answer = { email: string; kind: SuggestionEventKind; message: string };

type MarkedBy = { email: string; isUndone: boolean };
