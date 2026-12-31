import type { DocumentRule } from '#source/infrastructure/access-rules';
import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { accessRules, builtText, documentTextsFile } from '#source/infrastructure/access-rules';
import { isOwner } from '#source/infrastructure/administrators';
import { documentFileOf } from '#source/infrastructure/document-file';
import { HttpStatus } from '#source/infrastructure/http-status';
import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const DOCUMENT_LEVELS_KEY = 'document-levels';

export async function changeDocumentLevel(
  environment: Environment,
  request: Request,
  id: string,
  email: string,
): Promise<Response> {
  const isReserved = valueAt(await sentBody(request), 'isReserved');
  const { documents } = await accessRules(environment);
  if (!isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.ownerOnly);
  } else if (typeof isReserved !== 'boolean') {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  } else if (!documents.some((document) => document.id === id)) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
  }
  const levels = Object.fromEntries(await chosenLevels(environment));
  await environment.SUGESTOES.put(
    DOCUMENT_LEVELS_KEY,
    JSON.stringify({ ...levels, [id]: isReserved }),
  );
  return successResponse({ id, isReserved });
}

export async function isDocumentFileOpen(
  environment: Environment,
  pathname: string,
  email: string,
): Promise<boolean> {
  const file = documentFileOf(pathname);
  if (file == null || isOwner(environment, email)) {
    return true;
  }
  const documents = await documentsFor(environment, email);
  return documents.some(({ files, isLocked }) => !isLocked && files.includes(file));
}

export async function listDocuments(environment: Environment, email: string): Promise<Response> {
  const documents = await documentsFor(environment, email);
  const opened = documents.filter(({ isBuiltLocked, isLocked }) => isBuiltLocked && !isLocked);
  const texts = await Promise.all(opened.map(({ id }) => documentTexts(environment, id)));
  return successResponse({
    documents: texts.map(({ open }) => parsedJson(open)),
    lockedIds: documents.flatMap(({ id, isLocked }) => (isLocked ? [id] : [])),
    reservedIds: documents.flatMap(({ id, isReserved }) => (isReserved ? [id] : [])),
  });
}

export async function chosenReservedIds(environment: Environment): Promise<ReadonlySet<string>> {
  const levels = await chosenLevels(environment);
  return new Set([...levels].flatMap(([id, isReserved]) => (isReserved ? [id] : [])));
}

export async function chosenReservedFiles(environment: Environment): Promise<ReadonlySet<string>> {
  const ids = await chosenReservedIds(environment);
  if (ids.size === 0) {
    return new Set();
  }
  const { documents } = await accessRules(environment);
  return new Set(documents.flatMap(({ files, id }) => (ids.has(id) ? files : [])));
}

export async function lockedIdsFor(
  environment: Environment,
  email: string,
): Promise<ReadonlySet<string>> {
  const documents = await documentsFor(environment, email);
  return new Set(documents.flatMap(({ id, isLocked }) => (isLocked ? [id] : [])));
}

export async function lockedTexts(
  environment: Environment,
  email: string,
): Promise<ReadonlyArray<DocumentTexts>> {
  const documents = await documentsFor(environment, email);
  const late = documents.filter(({ isBuiltLocked, isLocked }) => isLocked && !isBuiltLocked);
  return Promise.all(late.map(({ id }) => documentTexts(environment, id)));
}

async function chosenLevels(environment: Environment): Promise<ReadonlyMap<string, boolean>> {
  const stored = parsedJson(await environment.SUGESTOES.get(DOCUMENT_LEVELS_KEY));
  return new Map(
    Object.entries(isRecord(stored) ? stored : {}).map(([id, level]) => [id, level !== false]),
  );
}

async function documentsFor(
  environment: Environment,
  email: string,
): Promise<ReadonlyArray<ShownDocument>> {
  const [{ documents }, levels, personId] = await Promise.all([
    accessRules(environment),
    chosenLevels(environment),
    environment.SUGESTOES.get(`${KeyPrefix.ACCESS_PERSON}${email}`),
  ]);
  const canOpenAll = isOwner(environment, email);
  return documents.map((document) => {
    const isReserved = levels.get(document.id) ?? document.isReserved;
    const isCited = personId != null && document.people.includes(personId);
    const { files, id, isReserved: isBuiltLocked } = document;
    return {
      files,
      id,
      isBuiltLocked,
      isLocked: isReserved && !canOpenAll && !isCited,
      isReserved,
    };
  });
}

async function documentTexts(environment: Environment, id: string): Promise<DocumentTexts> {
  const written = parsedJson(await builtText(environment, documentTextsFile(id)));
  const locked = valueAt(written, 'locked');
  const open = valueAt(written, 'open');
  if (typeof locked !== 'string' || typeof open !== 'string') {
    throw new UnreadableFamilyError();
  }
  return { locked, open };
}

export type DocumentTexts = { locked: string; open: string };

type LockState = { isBuiltLocked: boolean; isLocked: boolean };

type ShownDocument = LockState & Omit<DocumentRule, 'people'>;
