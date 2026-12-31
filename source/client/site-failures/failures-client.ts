import { callApi, listAt, textAt } from '#source/client/app/api-client';
import { numberOf, valueAt } from '#source/infrastructure/json-values';
import { SITE_FAILURES_PATH } from '#source/infrastructure/wire-format';

export async function loadFailures(): Promise<FailureList> {
  const { body, failure } = await callApi(SITE_FAILURES_PATH);
  return { failure, failures: listAt(body, 'failures').map((entry) => failureFrom(entry)) };
}

export async function removeFailure(id: string): Promise<string | null> {
  const { failure } = await callApi(`${SITE_FAILURES_PATH}/${id}`, { method: 'DELETE' });
  return failure;
}

function failureFrom(entry: unknown): ListedFailure {
  return {
    count: numberOf(valueAt(entry, 'count')),
    device: textAt(entry, 'device'),
    firstAt: textAt(entry, 'firstAt'),
    id: textAt(entry, 'id'),
    lastAt: textAt(entry, 'lastAt'),
    message: textAt(entry, 'message'),
    name: textAt(entry, 'name'),
    places: listAt(entry, 'places').map(String),
    screen: textAt(entry, 'screen'),
    version: textAt(entry, 'version'),
  };
}

type FailureList = { failure: string | null; failures: ReadonlyArray<ListedFailure> };

export type ListedFailure = {
  count: number;
  device: string;
  firstAt: string;
  id: string;
  lastAt: string;
  message: string;
  name: string;
  places: ReadonlyArray<string>;
  screen: string;
  version: string;
};
