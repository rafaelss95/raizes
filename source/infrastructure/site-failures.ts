import type { Environment, KeyValueStore } from '#source/infrastructure/cloudflare';
import { WindowName } from '#source/client/app/open-windows';
import { ViewId } from '#source/client/app/view-state';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { builtText, SITE_VERSION_FILE } from '#source/infrastructure/access-rules';
import { deviceKind } from '#source/infrastructure/device-kind';
import { logFailure } from '#source/infrastructure/failure-log';
import {
  failureMessage,
  failureName,
  failurePlaces,
  failureWords,
} from '#source/infrastructure/failure-words';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { isOwner } from '#source/infrastructure/owners';
import { lastingStore } from '#source/infrastructure/request-memory';
import { successResponse } from '#source/infrastructure/responses';
import {
  forgetFailure,
  storedFailures,
  storeFailure,
} from '#source/infrastructure/stored-failures';
import {
  FailureOrigin,
  SITE_FAILURES_PATH,
  START_SCREEN,
  UNKNOWN_ORIGIN,
} from '#source/infrastructure/wire-format';

const API_PATTERN = /^\/api\/[a-z-]{1,30}/u;
const BODY_LENGTH = 2000;
const FAILURE_ID_PATTERN = /^[\da-f]{16}$/u;
const REPEAT_WAIT_IN_MILLISECONDS = 600_000;
const SITE_PAGE = '/';
const VERSION_LENGTH = 12;
const VERSION_PATTERN = /^[\da-f]{7,40}$/u;
const recentFailures = new WeakMap<KeyValueStore, Map<string, number>>();
const screens = new Set<string>(
  [Object.values(ViewId), Object.values(WindowName), START_SCREEN].flat(),
);

export function handleSiteFailures(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  if (!isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.ownerOnly);
  }
  const id = pathname.slice(SITE_FAILURES_PATH.length + 1);
  if (request.method === 'GET' && id.length === 0) {
    return listFailures(environment);
  } else if (request.method === 'DELETE' && FAILURE_ID_PATTERN.test(id)) {
    return removeFailure(environment, id);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

export async function keepServerFailure(
  environment: Environment,
  failure: unknown,
  screen: string,
): Promise<void> {
  logFailure(failure);
  const words = failureWords(failure);
  if (isRepeated(environment, [words.name, words.message, ...words.places, screen].join('|'))) {
    return;
  }
  try {
    const version = shortVersion(await builtText(environment, SITE_VERSION_FILE));
    const seen = { ...words, device: '', origin: FailureOrigin.SERVER, screen, version };
    await storeFailure(environment, seen);
  } catch (error) {
    logFailure(error);
  }
}

export async function receiveFailure(
  environment: Environment,
  request: Request,
): Promise<Response> {
  const body = await smallBody(request);
  const screen = valueAt(body, 'screen');
  const seen = {
    device: deviceKind(request.headers.get('user-agent') ?? ''),
    message: failureMessage(cleanText(valueAt(body, 'message'), BODY_LENGTH)) ?? '',
    name: failureName(valueAt(body, 'name')),
    origin: FailureOrigin.PAGE,
    places: failurePlaces(cleanText(valueAt(body, 'places'), BODY_LENGTH)),
    screen: typeof screen === 'string' && screens.has(screen) ? screen : '',
    version: shortVersion(cleanText(valueAt(body, 'version'), BODY_LENGTH)),
  };
  const sender = request.headers.get('cf-connecting-ip') ?? UNKNOWN_ORIGIN;
  if (!(await storeFailure(environment, seen, sender))) {
    throw new RefusalError(HttpStatus.TOO_MANY_REQUESTS, copy.text.tooManySubmissions);
  }
  return successResponse({});
}

export function serverScreen(pathname: string): string {
  const [path = SITE_PAGE] = API_PATTERN.exec(pathname) ?? [];
  return path;
}

function isRepeated(environment: Environment, text: string): boolean {
  const store = lastingStore(environment.SUGESTOES);
  const recent = recentFailures.get(store) ?? new Map<string, number>();
  recentFailures.set(store, recent);
  const now = Date.now();
  if (now - (recent.get(text) ?? 0) < REPEAT_WAIT_IN_MILLISECONDS) {
    return true;
  }
  recent.set(text, now);
  return false;
}

async function listFailures(environment: Environment): Promise<Response> {
  return successResponse({ failures: await storedFailures(environment) });
}

async function removeFailure(environment: Environment, id: string): Promise<Response> {
  await forgetFailure(environment, id);
  return successResponse({ id });
}

function shortVersion(text: string | null): string {
  const version = text?.trim() ?? '';
  return VERSION_PATTERN.test(version) ? version.slice(0, VERSION_LENGTH) : '';
}

async function smallBody(request: Request): Promise<unknown> {
  const isJson = (request.headers.get('content-type') ?? '').startsWith('application/json');
  const text = isJson ? await smallText(request) : null;
  const body = parsedJson(text);
  if (body == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  return body;
}

async function smallText({ body }: Request): Promise<string | null> {
  const reader = body?.pipeThrough(new TextDecoderStream()).getReader();
  let text = '';
  let part = await reader?.read();
  while (part?.value != null && text.length <= BODY_LENGTH) {
    text += part.value;
    part = await reader?.read();
  }
  await reader?.cancel();
  return text.length > BODY_LENGTH ? null : text;
}
