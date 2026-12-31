import type { AllowedPerson } from '#source/infrastructure/api';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { DocumentTexts } from '#source/infrastructure/documents';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { digestOf } from '#source/infrastructure/access';
import { handleApiRequest } from '#source/infrastructure/api';
import { lockedTexts } from '#source/infrastructure/documents';
import { HttpStatus } from '#source/infrastructure/http-status';
import { parsedJson } from '#source/infrastructure/json-values';
import { keepServerFailure } from '#source/infrastructure/site-failures';
import {
  ACCESS_PATH,
  DOCUMENTS_PATH,
  PERSON_PHOTOS_PATH,
  START_ANSWERS_ELEMENT,
  TREE_CHANGES_PATH,
  UPDATES_PATH,
} from '#source/infrastructure/wire-format';

const startPaths = [
  ACCESS_PATH,
  DOCUMENTS_PATH,
  PERSON_PHOTOS_PATH,
  TREE_CHANGES_PATH,
  UPDATES_PATH,
] as const;
const WEAK_MARK = 'W/';

export async function pageWithAnswers(
  environment: Environment,
  request: Request,
  person: AllowedPerson,
): Promise<Response> {
  const [built, answers, lockedDocuments] = await Promise.all([
    environment.ASSETS.fetch(new Request(request.url)),
    startAnswers(environment, request, person),
    lockedTexts(environment, person.email),
  ]);
  const version = built.headers.get('etag');
  if (!built.ok || built.body == null || version == null) {
    return built;
  }
  const digest = await digestOf([version.replace(WEAK_MARK, ''), answers].join(' '));
  const tag = `${WEAK_MARK}"${digest}"`;
  const headers = new Headers(built.headers);
  headers.delete('content-length');
  headers.set('etag', tag);
  if (request.headers.get('if-none-match') === tag) {
    await built.body.cancel();
    return new Response(null, { headers, status: HttpStatus.SAME_AS_BEFORE });
  }
  const end = `<script data-element="${START_ANSWERS_ELEMENT}" type="application/json">${answers}</script>`;
  return lockedDocuments.length === 0
    ? new Response(built.body.pipeThrough(endingWith(end)), { headers })
    : new Response(`${withoutTexts(await built.text(), lockedDocuments)}${end}`, { headers });
}

function endingWith(text: string): TransformStream<Uint8Array, Uint8Array> {
  return new TransformStream({
    flush: (controller): void => {
      controller.enqueue(new TextEncoder().encode(text));
    },
  });
}

function withoutTexts(html: string, documents: ReadonlyArray<DocumentTexts>): string {
  let shown = html;
  for (const { locked, open } of documents) {
    if (!shown.includes(open)) {
      throw new UnreadableFamilyError();
    }
    shown = shown.replace(open, () => locked);
  }
  return shown;
}

async function answerOf(
  environment: Environment,
  address: URL,
  person: AllowedPerson,
): Promise<ReadonlyArray<readonly [string, unknown]>> {
  try {
    const response = await handleApiRequest(
      environment,
      new Request(address),
      address.pathname,
      person,
    );
    return response.ok ? [[address.pathname, parsedJson(await response.text())]] : [];
  } catch (error) {
    await keepServerFailure(environment, error, address.pathname);
    return [];
  }
}

async function startAnswers(
  environment: Environment,
  { url }: Request,
  person: AllowedPerson,
): Promise<string> {
  const answers = await Promise.all(
    startPaths.map((path) => answerOf(environment, new URL(path, url), person)),
  );
  return JSON.stringify(Object.fromEntries(answers.flat())).replaceAll('<', String.raw`\u003c`);
}
