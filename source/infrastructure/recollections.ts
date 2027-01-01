import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { isSentBy, storedSuggestions, withEvents } from '#source/infrastructure/stored-suggestions';
import {
  KeyPrefix,
  RecollectionReply,
  recollectionReplyOrNull,
  SuggestionStatus,
  wireFields,
} from '#source/infrastructure/wire-format';

const DATE_LENGTH = 40;
const ID_LENGTH = 200;
const ID_PATTERN = /^[a-z-]{1,20}:[\w-]{1,60}(?:\+[\w-]{1,60})?$/u;
const REPLY_LENGTH = 20;

export async function listRecollectionReplies(
  environment: Environment,
  email: string,
): Promise<Response> {
  const prefix = `${KeyPrefix.RECOLLECTION_REPLY}${email}:`;
  const [keys, suggestions] = await Promise.all([
    storedKeys(environment, prefix),
    storedSuggestions(environment),
  ]);
  const given = keys.flatMap(({ metadata, name }) => {
    const reply = recollectionReplyOrNull(cleanText(valueAt(metadata, 'reply'), REPLY_LENGTH));
    const createdAt = cleanText(valueAt(metadata, 'createdAt'), DATE_LENGTH);
    return reply == null ? [] : [{ createdAt, id: name.slice(prefix.length), reply }];
  });
  const answered = suggestions.flatMap((stored) => {
    const id = recollectionIdOrNull(stored.suggestion[wireFields.recollectionId]);
    const isRefused = withEvents(stored)[wireFields.status] === SuggestionStatus.REFUSED;
    const isOwn = isSentBy(stored, email);
    const createdAt = String(stored.suggestion[wireFields.createdAt]);
    return id == null || (isRefused && !isOwn) ? [] : [{ createdAt, id, isOwn }];
  });
  const unknown = given.filter(({ reply }) => reply === RecollectionReply.UNKNOWN);
  const own = answered.filter(({ isOwn }) => isOwn);
  return successResponse({
    closedIds: [...new Set([unknown, answered].flat().map(({ id }) => id))],
    replies: [
      given.map(({ createdAt, reply }) => ({ createdAt, reply })),
      own.map(({ createdAt }) => ({ createdAt, reply: RecollectionReply.ANSWERED })),
    ].flat(),
  });
}

export async function receiveRecollectionReply(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
  const body = await sentBody(request);
  const id = recollectionIdOrNull(valueAt(body, 'id'));
  const reply = recollectionReplyOrNull(cleanText(valueAt(body, 'reply'), REPLY_LENGTH));
  if (id == null || reply == null || reply === RecollectionReply.ANSWERED) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  const metadata = { createdAt: new Date().toISOString(), reply };
  const key = `${KeyPrefix.RECOLLECTION_REPLY}${email}:${id}`;
  await environment.SUGESTOES.put(key, '', { metadata });
  return successResponse({ id });
}

export function recollectionIdOrNull(value: unknown): string | null {
  const id = cleanText(value, ID_LENGTH);
  return ID_PATTERN.test(id) ? id : null;
}
