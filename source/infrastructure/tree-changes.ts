import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { StatusChange, TreeEntry } from '#source/client/tree-changes/change-types';
import type { ActiveEntry } from '#source/client/tree-changes/changed-family';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { StoredSuggestion } from '#source/infrastructure/stored-suggestions';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { undoneIds } from '#source/client/tree-changes/changed-family';
import { changeIdOrNull, treeChangeOrNull } from '#source/client/tree-changes/read-change';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { linkedPersonId } from '#source/infrastructure/access-emails';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, valueAt } from '#source/infrastructure/json-values';
import { noteFrom } from '#source/infrastructure/own-suggestions';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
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
  const active = await activeTreeChanges(environment);
  return successResponse({ entries: active.map((entry) => entryFor(entry, email)) });
}

function entryFor(entry: ActiveEntry, email: string): ActiveEntry {
  const isOwn = entry.suggestedByEmail === email;
  return { ...entry, email: '', isOwn, suggestedByEmail: '' };
}

export async function listTreeHistory(environment: Environment): Promise<Response> {
  return successResponse({ entries: await allTreeEntries(environment) });
}

export async function markTreeChange(
  environment: Environment,
  request: Request,
  id: string,
  email: string,
): Promise<Response> {
  const isUndone = valueAt(await sentBody(request), 'isUndone');
  if (typeof isUndone !== 'boolean') {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  const stored = await allTreeEntries(environment);
  const marked = stored.find((entry) => entry.id === id);
  if (marked == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.treeChangeNotFound);
  } else if (undoneIds(stored).has(id) === isUndone) {
    return successResponse({ entries: stored });
  }
  const change: StatusChange = { changeId: id, kind: isUndone ? ChangeKind.UNDO : ChangeKind.REDO };
  const last = stored.at(-1)?.createdAt ?? '';
  const entry = await newEntry(environment, crypto.randomUUID(), email, last);
  const entries = await storeTreeEntry(environment, { ...entry, change });
  const suggestions = marked.suggestionId.length === 0 ? [] : await storedSuggestions(environment);
  const suggestion = suggestions.find((other) => idOf(other) === marked.suggestionId);
  if (suggestion != null) {
    const kind = isUndone ? SuggestionEventKind.REOPENED : SuggestionEventKind.ADDED;
    await answer(environment, suggestion, { email, kind, message: '' });
  }
  return successResponse({ entries });
}

export async function receiveTreeChange(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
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
  return successResponse({ entries });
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

type Answer = { email: string; kind: SuggestionEventKind; message: string };
