import { valueAt } from '#source/infrastructure/json-values';

export enum DocumentAccess {
  FAMILY = 'family',
  LOCKED = 'locked',
  RESERVED = 'reserved',
}

export function isLockedDocument({ access }: AccessHolder): boolean {
  return access === DocumentAccess.LOCKED;
}

export function isOpenToFamily({ access }: AccessHolder): boolean {
  return access === DocumentAccess.FAMILY;
}

export function isReservedDocument({ access }: AccessHolder): boolean {
  return access === DocumentAccess.RESERVED;
}

export function reservedAccess(isReserved: boolean): DocumentAccess {
  return isReserved ? DocumentAccess.RESERVED : DocumentAccess.FAMILY;
}

export function writtenAccess(document: unknown): DocumentAccess | null {
  const access = valueAt(document, 'access');
  const isReserved = valueAt(document, 'isReserved');
  return (
    Object.values(DocumentAccess).find((known) => known === access) ??
    (typeof isReserved === 'boolean' ? reservedAccess(isReserved) : null)
  );
}

type AccessHolder = { access?: DocumentAccess };
