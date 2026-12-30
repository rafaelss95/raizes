import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';

export enum AccessKind {
  FAMILY = 'family',
  GUEST = 'guest',
}

const DAY_IN_MILLISECONDS = 86_400_000;
const MAXIMUM_DAY_COUNT = 366;
const accessKinds: ReadonlySet<unknown> = new Set(Object.values(AccessKind));

export function accessKindOrNull(value: unknown): AccessKind | null {
  return isAccessKind(value) ? value : null;
}

export function isGuestKind(kind: string): boolean {
  return accessKindOrNull(kind) === AccessKind.GUEST;
}

export function sentAccess(body: unknown): SentAccess | null {
  const kind = accessKindOrNull(valueAt(body, 'kind'));
  const dayCount = valueAt(body, 'dayCount');
  if (kind == null) {
    return null;
  } else if (!isGuestKind(kind) || (isRecord(body) && 'dayCount' in body && dayCount == null)) {
    return { expiresAt: null, kind };
  }
  return isDayCount(dayCount)
    ? { expiresAt: new Date(Date.now() + dayCount * DAY_IN_MILLISECONDS).toISOString(), kind }
    : null;
}

export function storedAccess(text: string | null): StoredAccess {
  const entry = parsedJson(text);
  if (!isRecord(entry) || Array.isArray(entry)) {
    return { expiresAt: null, hasEnded: true, kind: AccessKind.GUEST };
  } else if (!('kind' in entry) || entry.kind === AccessKind.FAMILY) {
    return { expiresAt: null, hasEnded: false, kind: AccessKind.FAMILY };
  }
  const { expiresAt } = entry;
  const end = typeof expiresAt === 'string' ? instantOrNull(expiresAt) : null;
  return {
    expiresAt: end?.toISOString() ?? null,
    hasEnded: end == null ? expiresAt != null : end.getTime() <= Date.now(),
    kind: AccessKind.GUEST,
  };
}

function isAccessKind(value: unknown): value is AccessKind {
  return accessKinds.has(value);
}

function isDayCount(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= MAXIMUM_DAY_COUNT
  );
}

type EndedAccess = { hasEnded: boolean };

export type SentAccess = { expiresAt: string | null; kind: AccessKind };

export type StoredAccess = EndedAccess & SentAccess;
