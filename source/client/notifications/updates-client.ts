import type { FamilyUpdate } from '#source/client/family/family-types';
import { callApi, listAt } from '#source/client/app/api-client';
import { isGuestPage } from '#source/client/app/guest-page';
import { isRecord } from '#source/infrastructure/json-values';
import { UPDATES_PATH } from '#source/infrastructure/wire-format';

const START_WAIT_IN_MILLISECONDS = 4000;

export async function loadUpdates(): Promise<ReadonlyArray<FamilyUpdate>> {
  if (isGuestPage()) {
    return [];
  }
  const signal = AbortSignal.timeout(START_WAIT_IN_MILLISECONDS);
  const { body } = await callApi(UPDATES_PATH, { signal });
  return listAt(body, 'updates').filter((update) => isUpdate(update));
}

function isUpdate(value: unknown): value is FamilyUpdate {
  return isRecord(value) && [value.createdAt, value.id, value.title].every((text) => isText(text));
}

function isText(value: unknown): value is string {
  return typeof value === 'string';
}
