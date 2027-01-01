import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { builtText, SEARCHES_FILE } from '#source/infrastructure/access-rules';
import { HttpStatus } from '#source/infrastructure/http-status';
import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { isOwner } from '#source/infrastructure/owners';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { requestStateOrNull } from '#source/infrastructure/wire-format';

const MAXIMUM_QUESTION_COUNT = 50;
const QUESTION_PATTERN = /^[\w-]{1,40}$/u;
const REQUESTS_KEY = 'research-requests';

export function handleResearchRequests(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
  if (!isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.ownerOnly);
  }
  switch (request.method) {
    case 'GET':
      return listRequests(environment);
    case 'POST':
      return markRequests(environment, request);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

async function listRequests(environment: Environment): Promise<Response> {
  const [requests, searches] = await Promise.all([
    storedRequests(environment),
    builtText(environment, SEARCHES_FILE),
  ]);
  const listed = parsedJson(searches);
  return successResponse({ requests, searches: Array.isArray(listed) ? listed : [] });
}

async function markRequests(environment: Environment, request: Request): Promise<Response> {
  const body = await sentBody(request);
  const questionIds = questionIdsFrom(valueAt(body, 'questionIds'));
  const state = requestStateOrNull(String(valueAt(body, 'state')));
  if (questionIds.length === 0 || questionIds.length > MAXIMUM_QUESTION_COUNT || state == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  const changedAt = new Date().toISOString();
  const requests = {
    ...(await storedRequests(environment)),
    ...Object.fromEntries(questionIds.map((id) => [id, { changedAt, state }])),
  };
  await environment.SUGESTOES.put(REQUESTS_KEY, JSON.stringify(requests));
  return successResponse({ requests });
}

function questionIdsFrom(value: unknown): ReadonlyArray<string> {
  const listed: ReadonlyArray<unknown> = Array.isArray(value) ? value : [];
  const ids = listed.filter((id) => typeof id === 'string');
  return ids.length === listed.length && ids.every((id) => QUESTION_PATTERN.test(id)) ? ids : [];
}

async function storedRequests(environment: Environment): Promise<JsonRecord> {
  const stored = parsedJson(await environment.SUGESTOES.get(REQUESTS_KEY));
  return isRecord(stored) ? stored : {};
}
