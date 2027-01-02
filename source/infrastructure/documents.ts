import type { FamilyDocument } from '#source/client/family/family-types';
import type { CitedPeople, ReservedReader } from '#source/client/family/locked-document';
import type { DocumentAddition, TreeEntry } from '#source/client/tree-changes/change-types';
import type { DocumentRule } from '#source/infrastructure/access-rules';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { BranchAdministrator } from '#source/infrastructure/stored-profiles';
import {
  DocumentAccess,
  isLockedDocument,
  isOpenToFamily,
  reservedAccess,
} from '#source/client/family/document-access';
import { lockedDocument, opensReserved } from '#source/client/family/locked-document';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { accessRules, builtText, documentTextsFile } from '#source/infrastructure/access-rules';
import { branchReach } from '#source/infrastructure/branch-reach';
import { documentFileOf } from '#source/infrastructure/document-file';
import { HttpStatus } from '#source/infrastructure/http-status';
import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { isOwner } from '#source/infrastructure/owners';
import { ReservedReach } from '#source/infrastructure/profile-permissions';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import {
  accessProfiles,
  branchAdministrators,
  linkedPersonId,
  permissionsOf,
} from '#source/infrastructure/stored-profiles';
import { keptTreeChanges } from '#source/infrastructure/stored-tree-changes';

const DOCUMENT_LEVELS_KEY = 'document-levels';

enum BuildState {
  ADDED = 'added',
  LOCKED = 'locked',
  OPEN = 'open',
}

export async function changeDocumentLevel(
  environment: Environment,
  request: Request,
  id: string,
  email: string,
): Promise<Response> {
  const isReserved = valueAt(await sentBody(request), 'isReserved');
  const documents = await documentRules(environment);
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

export function isDocumentFileOpen(
  environment: Environment,
  pathname: string,
  email: string,
): Promise<boolean> {
  return isFileOpen(environment, documentFileOf(pathname), email);
}

export async function isFileOpen(
  environment: Environment,
  file: string | null,
  email: string,
): Promise<boolean> {
  if (file == null || isOwner(environment, email)) {
    return true;
  }
  const documents = await documentsFor(environment, email);
  return documents.some((document) => !isLockedDocument(document) && document.files.includes(file));
}

export async function listDocuments(environment: Environment, email: string): Promise<Response> {
  const [documents, readers] = await Promise.all([
    documentsFor(environment, email),
    isOwner(environment, email) ? familyReaders(environment) : {},
  ]);
  const opened = documents.filter(
    (document) => document.build === BuildState.LOCKED && !isLockedDocument(document),
  );
  const texts = await Promise.all(opened.map(({ id }) => documentTexts(environment, id)));
  return successResponse({
    documents: texts.map(({ open }) => parsedJson(open)),
    lockedIds: documents.flatMap((document) => (isLockedDocument(document) ? [document.id] : [])),
    ...readers,
    reservedIds: documents.flatMap((document) => (isOpenToFamily(document) ? [] : [document.id])),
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
  return new Set(
    documents.flatMap((document) => (isLockedDocument(document) ? [document.id] : [])),
  );
}

export async function readableIdsFor(
  environment: Environment,
  email: string,
): Promise<ReadonlyArray<string>> {
  const documents = await documentsFor(environment, email);
  return documents.flatMap((document) => (isLockedDocument(document) ? [] : [document.id]));
}

export async function lockedTexts(
  environment: Environment,
  email: string,
): Promise<ReadonlyArray<DocumentTexts>> {
  const documents = await documentsFor(environment, email);
  const late = documents.filter(
    (document) => isLockedDocument(document) && document.build === BuildState.OPEN,
  );
  return Promise.all(late.map(({ id }) => documentTexts(environment, id)));
}

export async function withOpenDocuments<T extends TreeEntry>(
  environment: Environment,
  email: string,
  entries: ReadonlyArray<T>,
): Promise<ReadonlyArray<T>> {
  const documents = await documentsFor(environment, email);
  const shown = new Map(documents.map((document) => [document.id, document]));
  const canOpenAll = isOwner(environment, email);
  return entries.flatMap((entry) => openEntryOrNull(entry, shown, canOpenAll) ?? []);
}

function addedRule({ access, id, ownerIds, people, sheets }: FamilyDocument): KnownDocument {
  return {
    build: BuildState.ADDED,
    files: sheets.map(({ file }) => file),
    id,
    isReserved: access !== DocumentAccess.FAMILY,
    ownerIds,
    people,
  };
}

function builtRule(document: DocumentRule): KnownDocument {
  return { ...document, build: document.isReserved ? BuildState.LOCKED : BuildState.OPEN };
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
  const [documents, levels, reader] = await Promise.all([
    documentRules(environment),
    chosenLevels(environment),
    readerFor(environment, email),
  ]);
  return documents.map((document) => {
    const isReserved = levels.get(document.id) ?? document.isReserved;
    const isLocked = isReserved && !opensReserved(document, reader);
    const access = isLocked ? DocumentAccess.LOCKED : reservedAccess(isReserved);
    const { build, files, id } = document;
    return { access, build, files, id };
  });
}

async function documentRules(environment: Environment): Promise<ReadonlyArray<KnownDocument>> {
  const [{ documents }, changes] = await Promise.all([
    accessRules(environment),
    keptTreeChanges(environment),
  ]);
  const builtIds = new Set(documents.map(({ id }) => id));
  const added = changes.flatMap(({ change }) =>
    change.kind === ChangeKind.DOCUMENT && !builtIds.has(change.document.id)
      ? [addedRule(change.document)]
      : [],
  );
  return [documents.map((document) => builtRule(document)), added].flat();
}

async function familyReaders(environment: Environment): Promise<FamilyReaders> {
  const [administrators, { administrator, family }] = await Promise.all([
    branchAdministrators(environment),
    accessProfiles(environment),
  ]);
  return {
    administratorReach: administrator.reservedReach,
    administrators,
    familyReach: family.reservedReach,
  };
}

async function readerFor(environment: Environment, email: string): Promise<ReservedReader> {
  const [personId, { reservedReach: reach }] = await Promise.all([
    linkedPersonId(environment, email),
    permissionsOf(environment, email),
  ]);
  switch (reach) {
    case ReservedReach.ALL:
      return { isNear: () => true, personId, reach };
    case ReservedReach.BRANCH: {
      const { isNear } = await branchReach(environment, email);
      return { isNear, personId, reach };
    }
    case ReservedReach.CITED:
      return { isNear: () => false, personId, reach };
  }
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

function isTextLocked(id: string, shown: ReadonlyMap<string, ShownDocument>): boolean {
  const document = shown.get(id);
  return document != null && isLockedDocument(document);
}

function openEntryOrNull<T extends TreeEntry>(
  entry: T,
  shown: ReadonlyMap<string, ShownDocument>,
  canOpenAll: boolean,
): T | null {
  const { change } = entry;
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return entry;
    case ChangeKind.DOCUMENT:
      return {
        ...entry,
        change: { ...change, document: shownDocument(change, shown, canOpenAll) },
      };
    case ChangeKind.EDIT:
    case ChangeKind.HYPOTHESIS:
    case ChangeKind.LINK:
    case ChangeKind.REDO:
      return entry;
    case ChangeKind.TEXT:
      return isTextLocked(change.documentId, shown) ? null : entry;
    case ChangeKind.UNDO:
      return entry;
  }
}

function shownDocument(
  { document }: DocumentAddition,
  shown: ReadonlyMap<string, ShownDocument>,
  canOpenAll: boolean,
): FamilyDocument {
  const unknownAccess = canOpenAll ? DocumentAccess.RESERVED : DocumentAccess.LOCKED;
  const access = shown.get(document.id)?.access ?? unknownAccess;
  return isLockedDocument({ access }) ? lockedDocument(document) : { ...document, access };
}

type AccessState = { access: DocumentAccess };

type BuiltDocument = { build: BuildState };

export type DocumentTexts = { locked: string; open: string };

type FamilyReaders = {
  administratorReach: ReservedReach;
  administrators: ReadonlyArray<BranchAdministrator>;
  familyReach: ReservedReach;
};

type KnownDocument = BuiltDocument & Omit<DocumentRule, 'isOpenToGuests'>;

type ShownDocument = AccessState & Omit<KnownDocument, 'isReserved' | keyof CitedPeople>;
