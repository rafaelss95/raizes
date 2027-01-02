import type { StoredCopy } from '#source/infrastructure/backups/stored-copies';
import { callApi, jsonOptions, listAt, textAt } from '#source/client/app/api-client';
import { copyKindOf } from '#source/infrastructure/backups/copy-names';
import { numberOf, valueAt } from '#source/infrastructure/json-values';
import { BACKUPS_PATH } from '#source/infrastructure/wire-format';

export function loadCopies(): Promise<CopiesAnswer> {
  return copiesFrom();
}

export function makeCopy(): Promise<CopiesAnswer> {
  return copiesFrom(jsonOptions('POST', {}));
}

export async function restoreCopy(name: string): Promise<RestoreAnswer> {
  const { body, failure } = await callApi(`${BACKUPS_PATH}/${name}`, jsonOptions('POST', {}));
  return { failure, remainingCount: numberOf(valueAt(body, 'remainingCount')) };
}

async function copiesFrom(options?: RequestInit): Promise<CopiesAnswer> {
  const { body, failure } = await callApi(BACKUPS_PATH, options);
  const copies = listAt(body, 'copies').flatMap((entry) => {
    const name = textAt(entry, 'name');
    const kind = copyKindOf(name);
    return kind == null ? [] : [{ createdAt: textAt(entry, 'createdAt'), kind, name }];
  });
  return { copies, failure };
}

type CopiesAnswer = { copies: ReadonlyArray<StoredCopy>; failure: string | null };

type RestoreAnswer = { failure: string | null; remainingCount: number };
