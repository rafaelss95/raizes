import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { StoredSuggestion } from '#source/infrastructure/stored-suggestions';
import { copy, messageTooLongText } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { requireRate } from '#source/infrastructure/access';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import {
  foundSuggestion,
  isSentBy,
  storedSuggestions,
  withEvents,
} from '#source/infrastructure/stored-suggestions';
import {
  MAXIMUM_NOTE_LENGTH,
  storeSuggestionEvent,
} from '#source/infrastructure/suggestion-events';
import {
  RateName,
  SuggestionEventKind,
  SuggestionStatus,
  wireFields,
} from '#source/infrastructure/wire-format';

const MAXIMUM_REPLY_COUNT = 20;

export async function listOwnSuggestions(
  environment: Environment,
  email: string,
): Promise<Response> {
  const suggestions = await storedSuggestions(environment);
  const own = suggestions.filter((stored) => isSentBy(stored, email));
  return successResponse({ [wireFields.suggestions]: own.map((stored) => shownToSender(stored)) });
}

export async function replyToQuestion(
  environment: Environment,
  request: Request,
  id: string,
  email: string,
): Promise<Response> {
  const message = noteFrom(await sentBody(request));
  if (message.length === 0) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.replyMissing);
  }
  const stored = await foundSuggestion(environment, id);
  if (!isSentBy(stored, email)) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.suggestionNotFound);
  } else if (withEvents(stored)[wireFields.status] !== SuggestionStatus.WAITING) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.replyNotExpected);
  }
  await requireRate(environment, request, RateName.REPLY, MAXIMUM_REPLY_COUNT);
  const event = await storeSuggestionEvent(
    environment,
    { email, kind: SuggestionEventKind.REPLY, message, suggestionId: id },
    stored.events,
  );
  const events = [...stored.events, event];
  return successResponse({ [wireFields.suggestion]: shownToSender({ ...stored, events }) });
}

export function noteFrom(body: unknown): string {
  const note = cleanText(valueAt(body, wireFields.message), MAXIMUM_NOTE_LENGTH + 1);
  if (note.length > MAXIMUM_NOTE_LENGTH) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, messageTooLongText(MAXIMUM_NOTE_LENGTH));
  }
  return note;
}

function shownToSender(stored: StoredSuggestion): JsonRecord {
  const events = stored.events.map(({ createdAt, id, kind, message }) => ({
    createdAt,
    id,
    kind,
    message,
  }));
  return { ...withEvents(stored), [wireFields.events]: events };
}
