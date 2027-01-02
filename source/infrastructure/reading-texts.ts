import type { FamilyDocument } from '#source/client/family/family-types';
import type { Environment } from '#source/infrastructure/cloudflare';
import { isLockedDocument } from '#source/client/family/document-access';
import {
  keptLines,
  readingTextsAnswer,
  readTextsOrNull,
  withReadingTexts,
} from '#source/client/family/reading-texts';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { digestOf } from '#source/infrastructure/access';
import { builtFile, builtText, READING_TEXTS_FILE } from '#source/infrastructure/access-rules';
import { readableIdsFor } from '#source/infrastructure/documents';
import { HttpStatus } from '#source/infrastructure/http-status';
import { parsedJson } from '#source/infrastructure/json-values';

export async function sendReadingTexts(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
  const [built, ids] = await Promise.all([
    builtFile(environment, READING_TEXTS_FILE),
    readableIdsFor(environment, email),
  ]);
  if (!built.ok) {
    throw new UnreadableFamilyError();
  }
  const tag = `W/"${await digestOf([built.headers.get('etag'), ...ids].join(' '))}"`;
  const headers = {
    'cache-control': 'private, no-cache',
    'content-type': 'application/json; charset=utf-8',
    etag: tag,
    'x-content-type-options': 'nosniff',
  };
  if (request.headers.get('if-none-match') === tag) {
    await built.body?.cancel();
    return new Response(null, { headers, status: HttpStatus.SAME_AS_BEFORE });
  }
  const lines = keptLines(await built.text(), new Set(ids));
  return new Response(readingTextsAnswer(lines), { headers });
}

export async function wholeDocuments(
  environment: Environment,
  documents: ReadonlyArray<FamilyDocument>,
): Promise<ReadonlyArray<FamilyDocument>> {
  const openIds = new Set(
    documents.flatMap((document) => (isLockedDocument(document) ? [] : [document.id])),
  );
  const lines = keptLines((await builtText(environment, READING_TEXTS_FILE)) ?? '', openIds);
  const texts = new Map(
    lines.flatMap((line) => {
      const each = readTextsOrNull(parsedJson(line));
      return each == null ? [] : [[each.id, each] as const];
    }),
  );
  if (texts.size < openIds.size) {
    throw new UnreadableFamilyError();
  }
  return documents.map((document) => withReadingTexts(document, texts));
}
